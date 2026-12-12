import mongoose from 'mongoose';

export const SERVICE_ENVIRONMENTS = ['production', 'staging', 'development'];
export const SERVICE_STATUSES = ['operational', 'degraded', 'outage'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [80, 'Service name cannot exceed 80 characters']
    },
    environment: {
      type: String,
      enum: {
        values: SERVICE_ENVIRONMENTS,
        message: 'Environment must be production, staging, or development'
      },
      default: 'production'
    },
    status: {
      type: String,
      enum: {
        values: SERVICE_STATUSES,
        message: 'Status must be operational, degraded, or outage'
      },
      default: 'operational'
    },
    owner: {
      type: String,
      required: [true, 'Owner team or engineer is required'],
      trim: true,
      maxlength: [60, 'Owner cannot exceed 60 characters']
    },
    endpointUrl: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => {
          if (!value) return true;
          return /^https?:\/\/.+/.test(value);
        },
        message: 'Endpoint URL must start with http:// or https://'
      }
    },
    endpointHealth: {
      type: String,
      enum: ['unknown', 'healthy', 'unhealthy', 'blocked'],
      default: 'unknown'
    },
    endpointLastCheckedAt: {
      type: Date,
      default: null
    },
    endpointLastStatusCode: {
      type: Number,
      default: null
    },
    endpointLastError: {
      type: String,
      default: ''
    },
    slaTarget: {
      type: Number,
      min: [90, 'SLA target must be at least 90%'],
      max: [100, 'SLA target cannot exceed 100%'],
      default: 99.9
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

serviceSchema.index({ name: 1, environment: 1 }, { unique: true });

export const Service = mongoose.model('Service', serviceSchema);
