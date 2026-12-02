import { beforeEach, expect, test, vi } from 'vitest';

const { client, connect } = vi.hoisted(() => {
    const client = {
        query: vi.fn(),
        release: vi.fn()
    };

    return { client, connect: vi.fn(async () => client) };
});

vi.mock('../../src/models/db.js', () => ({
    default: { connect }
}));

import { findOrCreateSocialUser } from '../../src/models/forms/socialAuth.js';
import { verifyPassword } from '../../src/models/forms/login.js';

const oauthIdentity = {
    provider: 'google',
    providerUserId: 'google-user-123',
    email: 'driver@example.com',
    emailVerified: true,
    name: 'Taylor Driver',
    profileImage: 'https://example.com/avatar.png'
};

beforeEach(() => {
    client.query.mockReset();
    client.release.mockReset();
    connect.mockClear();
});

test('authenticates an existing identity using its provider and external ID', async () => {
    const user = {
        id: 8,
        name: 'Taylor Driver',
        email: 'driver@example.com',
        profile_image: null,
        is_active: true,
        roleName: 'customer'
    };
    client.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [user] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

    const result = await findOrCreateSocialUser(oauthIdentity);

    expect(result.user).toMatchObject({ id: 8, name: 'Taylor Driver' });
    expect(client.query.mock.calls[1][1]).toEqual(['google', 'google-user-123']);
    expect(client.query.mock.calls.some(([sql]) => sql.includes('INSERT INTO users'))).toBe(
        false
    );
    expect(client.release).toHaveBeenCalledOnce();
});

test('does not link a matching email to an existing local account', async () => {
    client.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 14 }] })
        .mockResolvedValueOnce({ rows: [] });

    const result = await findOrCreateSocialUser(oauthIdentity);

    expect(result).toEqual({
        error: 'An account with this email already exists. Sign in using its existing method.'
    });
    expect(client.query.mock.calls.some(([sql]) => sql.includes('INSERT INTO oauth_identities'))).toBe(
        false
    );
    expect(client.release).toHaveBeenCalledOnce();
});

test('creates OAuth users without a password and persists provider profile data', async () => {
    client.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 2 }] })
        .mockResolvedValueOnce({
            rows: [
                {
                    id: 21,
                    name: 'Taylor Driver',
                    email: 'driver@example.com',
                    profile_image: 'https://example.com/avatar.png',
                    is_active: true
                }
            ]
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

    const result = await findOrCreateSocialUser(oauthIdentity);
    const userInsert = client.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO users'));
    const identityInsert = client.query.mock.calls.find(([sql]) =>
        sql.includes('INSERT INTO oauth_identities')
    );

    expect(result.user).toMatchObject({ id: 21, roleName: 'customer' });
    expect(userInsert[0]).toContain('VALUES ($1, $2, NULL, $3, $4, true)');
    expect(userInsert[1]).toEqual([
        'Taylor Driver',
        'driver@example.com',
        2,
        'https://example.com/avatar.png'
    ]);
    expect(identityInsert[1]).toEqual([
        'google',
        'google-user-123',
        21,
        'driver@example.com',
        'Taylor Driver',
        'https://example.com/avatar.png'
    ]);
    expect(client.release).toHaveBeenCalledOnce();
});

test('rejects password login for an OAuth-only account without a stored hash', async () => {
    await expect(verifyPassword('any-password', null)).resolves.toBe(false);
});
