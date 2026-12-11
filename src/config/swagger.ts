import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Velo API',
      version: '1.0.0',
      description: 'Velo — Tech Events & Workshop Booking Platform REST API',
    },
    servers: [
      {
        url: '/api/v1',
        description: 'API v1',
      },
    ],
    components: {
      securitySchemes: {
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'velo_token',
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Liveness and readiness probes' },
      { name: 'Auth', description: 'Authentication and session management' },
      { name: 'Users', description: 'User profile and personal data' },
      { name: 'Events', description: 'Public event discovery and organizer event management' },
      { name: 'Bookings', description: 'Seat booking, idempotency, and cancellation' },
      { name: 'Attendance', description: 'Organizer attendee list and check-in' },
      { name: 'Admin', description: 'Platform administration and moderation' },
    ],
  },
  apis: ['./src/modules/**/*.routes.ts', './src/app.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
