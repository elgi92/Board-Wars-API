'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('users', [{
      school_id: '2099-0033',
      full_name: 'Board Wars Second Host',
      email: 'host.2099-0033@boardwars.test',
      role: 'HOST',
      created_at: new Date('2026-11-15T00:00:00.000Z'),
    }], { ignoreDuplicates: true });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { school_id: '2099-0033' }, {});
  },
};
