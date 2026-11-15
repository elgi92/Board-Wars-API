'use strict';

const bcrypt = require('bcryptjs');

const DEMO_PASSWORD = 'Postman-Pass-2026';
const DEMO_SCHOOL_IDS = ['2099-0001', '2099-0002', '2099-0003'];

module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: passwordHash },
      { school_id: DEMO_SCHOOL_IDS },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: null },
      { school_id: DEMO_SCHOOL_IDS },
    );
  },
};
