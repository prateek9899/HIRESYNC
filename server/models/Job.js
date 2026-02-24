const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a job title'],
        trim: true
    },
    company: {
        type: String,
        required: [true, 'Please add a company name'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Please add a description']
    },
    requirements: {
        type: [String],
        required: [true, 'Please add at least one requirement']
    },
    skills: {
        type: [String],
        required: [true, 'Please add required skills']
    },
    location: {
        type: String,
        required: [true, 'Please add a location']
    },
    salary: {
        type: String,
        default: 'Not disclosed'
    },
    jobType: {
        type: String,
        enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'],
        default: 'Full-time'
    },
    postedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Job', jobSchema);
