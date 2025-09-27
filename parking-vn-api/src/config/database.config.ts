import { registerAs } from '@nestjs/config';

export default registerAs('database', () => {
  // Build MongoDB URI with password replacement
  const baseUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/parking-vn';
  const password = process.env.MONGODB_PASSWORD || '';
  
  // URL encode the password to handle special characters like @ and !
  const encodedPassword = encodeURIComponent(password);
  const uri = baseUri.replace('<db_password>', encodedPassword);

  return {
    uri,
    options: {
      // Connection pool settings optimized for MongoDB Atlas
      maxPoolSize: 50,
      minPoolSize: 5,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      
      // For Vietnam region optimization with Atlas
      readPreference: 'primaryPreferred',
      retryWrites: true,
      w: 'majority',
      
      // Atlas connection options
      ssl: true,
      authSource: 'admin',
      connectTimeoutMS: 10000,
      heartbeatFrequencyMS: 10000,
    },
  };
});
