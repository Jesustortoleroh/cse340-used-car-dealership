import { randomBytes } from 'node:crypto';
import { appendFileSync, writeFileSync } from 'node:fs';
import db from '../../src/models/db.js';
import { env } from '../../src/config/env.js';
import { ensureEnhancementSchema, setupDatabase, testConnection } from '../../src/models/setup.js';
import { ensureSocialAuthSchema } from '../../src/models/forms/socialAuth.js';
import { hashPassword } from '../../src/models/forms/registration.js';

if (env.NODE_ENV !== 'test') {
    throw new Error('The E2E fixture can only run with NODE_ENV=test.');
}

const email = 'e2e-customer@example.test';
const password = `${randomBytes(24).toString('base64url')}Q7!`;

try {
    await testConnection();
    await setupDatabase();
    await ensureEnhancementSchema();
    await ensureSocialAuthSchema();

    const roleResult = await db.query("SELECT id FROM roles WHERE role_name = 'customer'");
    const customerRoleId = roleResult.rows[0]?.id;

    if (!customerRoleId) {
        throw new Error('Cannot seed the E2E user: customer role is missing.');
    }

    await db.query(
        `
            INSERT INTO users (name, email, password, role_id, is_active)
            VALUES ($1, $2, $3, $4, true)
            ON CONFLICT (email) DO UPDATE
            SET name = EXCLUDED.name,
                password = EXCLUDED.password,
                role_id = EXCLUDED.role_id,
                is_active = true
        `,
        ['E2E Customer', email, await hashPassword(password), customerRoleId]
    );

    if (process.env.GITHUB_OUTPUT) {
        appendFileSync(process.env.GITHUB_OUTPUT, `email=${email}\npassword=${password}\n`);
    } else {
        writeFileSync(
            '.env.e2e.local',
            `E2E_TEST_USER_EMAIL=${email}\nE2E_TEST_USER_PASSWORD=${password}\n`,
            { mode: 0o600 }
        );
        console.log('Created a disposable E2E account and saved its credentials locally.');
    }
} finally {
    await db.end();
}
