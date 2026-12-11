import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['critical', 'high', 'medium', 'low'];
export const INCIDENT_STATUSES = ['investigating', 'identified', 'monitoring', 'resolved'];

const timelineEntrySchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, 'Timeline update message is required'],
      trim: true,
      maxlength: [500, 'Timeline message cannot exceed 500 characters']
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true
    },
    author: {
      type: String,
      trim: true,
      default: 'On-Call Engineer'
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Incident title must be at least 4 characters'],
      maxlength: [140, 'Incident title cannot exceed 140 characters']
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: [1500, 'Description cannot exceed 1500 characters']
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Affected service is required']
    },
    severity: {
      type: String,
      enum: {
        values: INCIDENT_SEVERITIES,
        message: 'Severity must be critical, high, medium, or low'
      },
      default: 'medium'
    },
    status: {
      type: String,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be investigating, identified, monitoring, or resolved'
      },
      default: 'investigating'
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [60, 'Assignee cannot exceed 60 characters'],
      default: 'Unassigned'
    },
    rootCause: {
      type: String,
      trim: true,
      maxlength: [500, 'Root cause cannot exceed 500 characters'],
      default: ''
    },
    timeline: {
      type: [timelineEntrySchema],
      default: []
    },
    resolvedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1, status: 1 });

export const Incident = mongoose.model('Incident', incidentSchema);
