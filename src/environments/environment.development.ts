// Development settings (used by `npm start`). Same shape as environment.ts.
// The local backend keeps test data out of the deployed database:
// start it with `docker compose up -d` and `./mvnw spring-boot:run` in the backend folder.
// To use the deployed API instead, set apiUrl to 'https://workshop-desk-api.onrender.com'.
export const environment = {
  apiUrl: 'http://localhost:8080',
  auth: {
    authority: 'https://dev-8cqhzs6kt6ocflxl.us.auth0.com',
    clientId: 'kk0F6F8cfcqFXXSUu54hff2lzcY1QkYC',
    audience: 'https://workshop-desk-api',
  },
};
