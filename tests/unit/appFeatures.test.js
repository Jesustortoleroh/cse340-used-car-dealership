import { test, expect } from 'vitest';
import { validationResult } from 'express-validator';
import { parseInventoryFilters } from '../../src/utils/inventoryFilters.js';
import {
    testDriveValidation,
    vehicleTrustDetailsValidation
} from '../../src/middleware/validation/forms.js';

const getValidationErrors = async (validators, body) => {
    const req = { body };
    await Promise.all(validators.slice(0, -1).map((validator) => validator.run(req)));
    return validationResult(req).array();
};

const expectBadRequest = (callback) => {
    let error;
    try {
        callback();
    } catch (caughtError) {
        error = caughtError;
    }
    expect(error).toMatchObject({ status: 400 });
};

test('parses inventory filters and normalizes the default category', () => {
    expect(
        parseInventoryFilters({
            category: 'All',
            minPrice: '5000',
            maxPrice: '20000',
            minYear: '2018',
            maxYear: '2022',
            maxMileage: '80000',
            sort: 'price_asc',
            page: '2'
        })
    ).toEqual({
        search: '',
        category: '',
        minPrice: 5000,
        maxPrice: 20000,
        minYear: 2018,
        maxYear: 2022,
        maxMileage: 80000,
        dealer: '',
        sort: 'price_asc',
        page: 2
    });
});

test('rejects invalid ranges, repeated query values, and unsafe sort values', () => {
    expectBadRequest(() => parseInventoryFilters({ minPrice: '20000', maxPrice: '10000' }));
    expectBadRequest(() => parseInventoryFilters({ page: ['1', '2'] }));
    expectBadRequest(() => parseInventoryFilters({ sort: 'price_asc; DROP TABLE vehicles' }));
    expectBadRequest(() => parseInventoryFilters({ minYear: '1800' }));
});

test('accepts a future test-drive slot and rejects a past date', async () => {
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const preferred_date = tomorrow.toISOString().slice(0, 10);

    expect(
        await getValidationErrors(testDriveValidation, {
            preferred_date,
            preferred_time: '09:30'
        })
    ).toEqual([]);
    expect(
        await getValidationErrors(testDriveValidation, {
            preferred_date: '2000-01-01',
            preferred_time: '09:30'
        })
    ).not.toHaveLength(0);
});

test('accepts valid VINs and rejects excluded VIN characters', async () => {
    expect(
        await getValidationErrors(vehicleTrustDetailsValidation, {
            vin: '1HGCM82633A004352',
            inspection_notes: '',
            service_history: ''
        })
    ).toEqual([]);
    expect(
        await getValidationErrors(vehicleTrustDetailsValidation, {
            vin: '1HGCM82633I004352',
            inspection_notes: '',
            service_history: ''
        })
    ).not.toHaveLength(0);
});
