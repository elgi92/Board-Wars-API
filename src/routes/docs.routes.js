const fs = require('fs');
const path = require('path');
const { Router } = require('express');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const pkg = require('../../package.json');

const spec = YAML.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'openapi.yaml'), 'utf8'));
spec.info.version = pkg.version;

const router = Router();
router.get('/openapi.json', (req, res) => res.json(spec));
router.use('/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'Board Wars API docs' }));

module.exports = router;
