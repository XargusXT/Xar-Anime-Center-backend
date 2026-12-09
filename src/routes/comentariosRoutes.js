const express = require('express');
const router = express.Router();
const comentariosControllers = require('../controllers/comentariosControllers');

// POST /api/comentarios
router.post('/add', comentariosControllers.add);
router.post('/getAll', comentariosControllers.getAll);
router.post('/borrar', comentariosControllers.borrar);


module.exports = router;