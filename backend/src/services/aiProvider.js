const disabledProviderError = () => Object.assign(
  new Error('Paid AI provider calls are disabled; Campus Cart uses local, no-cost assistance'),
  { statusCode: 503, code: 'AI_PROVIDER_DISABLED' }
);

const disabledProviderCall = async () => {
  throw disabledProviderError();
};

module.exports = {
  createCompletion: disabledProviderCall,
  createJsonCompletion: disabledProviderCall,
  createEmbeddings: disabledProviderCall
};
