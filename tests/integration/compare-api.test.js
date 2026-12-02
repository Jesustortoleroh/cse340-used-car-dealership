import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const errorSchema = z.object({
    error: z.string()
});

const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000';

describe('GET /compare/:vehicleId', () => {
    it('returns a validated JSON error for a non-numeric vehicle ID', async () => {
        const response = await fetch(`${baseUrl}/compare/not-a-number`);

        expect(response.status).toBe(400);
        expect(response.headers.get('content-type')).toContain('application/json');

        const body = errorSchema.parse(await response.json());
        expect(body.error).toBe('Invalid vehicle ID');
    });
});
