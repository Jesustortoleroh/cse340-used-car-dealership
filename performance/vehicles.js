/* global __ENV */

import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

export const options = {
    stages: [
        { duration: '30s', target: 10 },
        { duration: '1m', target: 10 },
        { duration: '30s', target: 0 }
    ],
    thresholds: {
        http_req_failed: ['rate<0.01'],
        http_req_duration: ['p(95)<500']
    }
};

export default function () {
    const response = http.get(`${baseUrl}/vehicles`, {
        tags: { name: 'vehicles-list' }
    });

    check(response, {
        'GET /vehicles responds with 200': (res) => res.status === 200
    });

    sleep(1);
}
