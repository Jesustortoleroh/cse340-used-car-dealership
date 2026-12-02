import db from '../db.js';

const userColumns = `
    u.id,
    u.name,
    u.email,
    u.profile_image,
    u.avatar_style,
    u.last_login,
    u.is_active,
    u.created_at,
    r.role_name AS "roleName"
`;

const ensureSocialAuthSchema = async () => {
    await db.query('ALTER TABLE users ALTER COLUMN password DROP NOT NULL');
    await db.query(`
        CREATE TABLE IF NOT EXISTS oauth_identities (
            provider VARCHAR(20) NOT NULL CHECK (provider IN ('google', 'github')),
            provider_user_id VARCHAR(255) NOT NULL,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            email VARCHAR(255) NOT NULL,
            email_verified BOOLEAN NOT NULL DEFAULT true,
            display_name VARCHAR(255),
            profile_image VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (provider, provider_user_id)
        )
    `);
    await db.query(`
        ALTER TABLE oauth_identities
            ADD COLUMN IF NOT EXISTS display_name VARCHAR(255),
            ADD COLUMN IF NOT EXISTS profile_image VARCHAR(255)
    `);
};

const findOrCreateSocialUser = async (identity, retryOnConflict = true) => {
    const client = await db.connect();
    let retry;

    try {
        await client.query('BEGIN');

        const linkedUser = await client.query(
            `
                SELECT ${userColumns}
                FROM oauth_identities oi
                JOIN users u ON u.id = oi.user_id
                JOIN roles r ON r.id = u.role_id
                WHERE oi.provider = $1 AND oi.provider_user_id = $2
                FOR UPDATE OF u
            `,
            [identity.provider, identity.providerUserId]
        );

        if (linkedUser.rows[0]) {
            const user = linkedUser.rows[0];
            if (user.is_active === false) {
                await client.query('COMMIT');
                return { error: 'Your account has been deactivated. Please contact support.' };
            }

            const email = normalizeVerifiedEmail(identity);
            const displayName = normalizeName(identity.name);
            const profileImage = normalizeProfileImage(identity.profileImage);

            await client.query(
                `
                    UPDATE oauth_identities
                    SET email = COALESCE($3, email),
                        email_verified = CASE WHEN $3 IS NULL THEN email_verified ELSE true END,
                        display_name = COALESCE($4, display_name),
                        profile_image = COALESCE($5, profile_image)
                    WHERE provider = $1 AND provider_user_id = $2
                `,
                [identity.provider, identity.providerUserId, email, displayName, profileImage]
            );
            await client.query(
                `
                    UPDATE users
                    SET name = COALESCE($2, name),
                        profile_image = COALESCE($3, profile_image)
                    WHERE id = $1
                `,
                [user.id, displayName, profileImage]
            );
            await client.query('COMMIT');
            return {
                user: {
                    ...user,
                    name: displayName || user.name,
                    profile_image: profileImage || user.profile_image
                }
            };
        }

        const email = normalizeVerifiedEmail(identity);

        if (email === null) {
            await client.query('COMMIT');
            return { error: 'A verified email address is required to sign in with this provider.' };
        }

        const existingUser = await client.query(
            `
                SELECT id
                FROM users
                WHERE LOWER(email) = LOWER($1)
                LIMIT 1
            `,
            [email]
        );

        if (existingUser.rows[0]) {
            await client.query('COMMIT');
            return {
                error: 'An account with this email already exists. Sign in using its existing method.'
            };
        }

        const roleResult = await client.query(`SELECT id FROM roles WHERE role_name = 'customer'`);

        if (!roleResult.rows[0]) {
            throw new Error('The customer role is missing from the database');
        }

        const candidateName = normalizeName(identity.name);
        const emailName = email.split('@')[0].slice(0, 255);
        const name =
            candidateName || (emailName.length >= 2 ? emailName : 'Customer');
        const profileImage = normalizeProfileImage(identity.profileImage);
        const newUserResult = await client.query(
            `
                INSERT INTO users (name, email, password, role_id, profile_image, is_active)
                VALUES ($1, $2, NULL, $3, $4, true)
                RETURNING id, name, email, profile_image, avatar_style, last_login, is_active, created_at
            `,
            [name, email, roleResult.rows[0].id, profileImage]
        );
        const user = { ...newUserResult.rows[0], roleName: 'customer' };

        await client.query(
            `
                INSERT INTO oauth_identities (
                    provider, provider_user_id, user_id, email, email_verified, display_name, profile_image
                )
                VALUES ($1, $2, $3, $4, true, $5, $6)
            `,
            [identity.provider, identity.providerUserId, user.id, email, name, profileImage]
        );
        await client.query('COMMIT');
        return { user };
    } catch (error) {
        await client.query('ROLLBACK');

        if (error.code !== '23505') {
            throw error;
        }

        if (retryOnConflict) {
            retry = true;
        } else if (error.constraint === 'users_email_key') {
            return {
                error: 'An account with this email already exists. Sign in using its existing method.'
            };
        } else {
            throw error;
        }
    } finally {
        client.release();
    }

    if (retry) {
        return findOrCreateSocialUser(identity, false);
    }
};

const normalizeEmail = (email) => {
    if (typeof email !== 'string') {
        return null;
    }

    const normalizedEmail = email.trim().toLowerCase();
    return normalizedEmail.length <= 255 ? normalizedEmail : null;
};

const normalizeVerifiedEmail = (identity) => {
    if (identity.emailVerified !== true) {
        return null;
    }

    const email = normalizeEmail(identity.email);
    return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
};

const normalizeName = (name) =>
    typeof name === 'string' && name.trim().length >= 2 ? name.trim().slice(0, 255) : null;

const normalizeProfileImage = (profileImage) =>
    typeof profileImage === 'string' && profileImage.length <= 255 ? profileImage : null;

export { ensureSocialAuthSchema, findOrCreateSocialUser };
