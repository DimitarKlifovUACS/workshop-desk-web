// Production settings (used by `npm run build`, i.e. the deployed app).
// Everything here is public: it ends up in the JavaScript every browser downloads. Never put secrets here.
export const environment = {
  apiUrl: 'https://workshop-desk-api.onrender.com',
  auth: {
    authority: 'https://dev-8cqhzs6kt6ocflxl.us.auth0.com',
    clientId: 'kk0F6F8cfcqFXXSUu54hff2lzcY1QkYC',
    audience: 'https://workshop-desk-api',
  },
};
