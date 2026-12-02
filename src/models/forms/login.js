import bcrypt from 'bcrypt';
import db from '../db.js';

/**
 * Find a user by email address for login verification.
 * 
 * @param {string} email - Email address to search for
 * @returns {Promise<Object|null>} User object with password hash or null if not found
 */
const findUserByEmail = async (email) => {
    const query = `
        SELECT 
            users.id, 
            users.name, 
            users.email, 
            users.password, 
            users.profile_image,
            users.avatar_style,
            users.last_login,
            users.is_active,
            users.created_at,
            roles.role_name AS "roleName"
        FROM users
        LEFT JOIN roles ON users.role_id = roles.id
        WHERE LOWER(users.email) = LOWER($1)
        LIMIT 1
    `;
    const result = await db.query(query, [email]);
    return result.rows[0] || null;
};

/**
 * Find a user by email address only (for notifications and other purposes)
 * 
 * @param {string} email - Email address to search for
 * @returns {Promise<Object|null>} User object with id, name, email or null if not found
 */
const findUserByEmailOnly = async (email) => {
    const query = `
        SELECT 
            id, 
            name, 
            email
        FROM users
        WHERE LOWER(email) = LOWER($1)
        LIMIT 1
    `;
    const result = await db.query(query, [email]);
    return result.rows[0] || null;
};

/**
 * Verify a plain text password against a stored bcrypt hash.
 * 
 * @param {string} plainPassword - The password to verify
 * @param {string} hashedPassword - The stored password hash
 * @returns {Promise<boolean>} True if password matches, false otherwise
 */
const verifyPassword = async (plainPassword, hashedPassword) => {
    if (typeof hashedPassword !== 'string') {
        return false;
    }

    return await bcrypt.compare(plainPassword, hashedPassword);
};

export { 
    findUserByEmail, 
    findUserByEmailOnly,
    verifyPassword 
};