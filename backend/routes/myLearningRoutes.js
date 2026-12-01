const express = require('express');
const router = express.Router();
const myLearningController = require('../controllers/myLearningController');

// A. Reflections
router.get('/reflections', myLearningController.getReflections);
router.post('/reflections', myLearningController.createReflection);
router.put('/reflections/:id', myLearningController.updateReflection);
router.delete('/reflections/:id', myLearningController.deleteReflection);

// B. Key Takeaways
router.get('/takeaways', myLearningController.getTakeaways);
router.post('/takeaways', myLearningController.createTakeaway);
router.put('/takeaways/:id', myLearningController.updateTakeaway);
router.delete('/takeaways/:id', myLearningController.deleteTakeaway);

// C. Personal Notes
router.get('/notes', myLearningController.getNotes);
router.post('/notes', myLearningController.createNote);
router.put('/notes/:id', myLearningController.updateNote);
router.delete('/notes/:id', myLearningController.deleteNote);

module.exports = router;
