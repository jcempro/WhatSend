// Projeção da RN046 no laboratório, compartilhada por ambas as pontas.
const rules = structuredClone(require('../../src/config-restrictions.json').env)
rules.RECIPIENT_INTERLEAVING_GROUP_SIZE.min = 2
delete rules.RECIPIENT_INTERLEAVING_GROUP_SIZE.max
rules.RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE.min = 2
delete rules.RECIPIENT_MESSAGES_PER_TURN.max
module.exports = rules
