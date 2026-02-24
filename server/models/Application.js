const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
    job: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
        required: true
    },
    candidate: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    resumeText: {
        type: String,
        required: function () { return this.status !== 'invited'; } // Resume text required unless invited
    },
    coverLetter: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['applied', 'reviewed', 'shortlisted', 'rejected', 'hired', 'invited'],
        default: 'applied'
    },
    recruiterMessage: {
        type: String, // Message from recruiter when inviting
        default: ''
    },
    matchScore: {
        type: Number,
        default: 0
    },
    matchBreakdown: {
        skillsScore: { type: Number, default: 0 },
        requirementsScore: { type: Number, default: 0 },
        descriptionScore: { type: Number, default: 0 }
    },
    appliedAt: {
        type: Date,
        default: Date.now
    }
});

// Prevent duplicate applications
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
