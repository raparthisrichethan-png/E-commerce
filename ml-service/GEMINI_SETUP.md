# Google Gemini API Setup Instructions

## How to Get Your Gemini API Key

1. **Go to Google AI Studio**: Visit [https://aistudio.google.com/](https://aistudio.google.com/)

2. **Sign in**: Use your Google account

3. **Create API Key**: Click on "Get API key" or go to API Keys section

4. **Generate Key**: Click "Create API key" and copy it immediately

5. **Add to your .env file**: Replace `your_gemini_api_key_here` in the `.env` file with your actual API key

## Example .env file:
```
MONGO_URI=mongodb+srv://ajaymedaboina9676381509_db_user:joJYQIg9HF2lkVzJ@cluster0.mqjltzx.mongodb.net/ecommerce
GEMINI_API_KEY=AIzaSyDYipTorw5_Zk28It7PHjsYdLUH3RQYk8A
```

## Important Notes:
- **Free Tier Limits**: Gemini has daily and per-minute rate limits
- **Quota Management**: Monitor usage at [Google AI Studio](https://aistudio.google.com/)
- **Upgrade Option**: For higher limits, consider Google Cloud billing
- **Fallback Behavior**: Chatbot works with rule-based responses when AI quota is exceeded

## Current Implementation:
- **Model**: Gemini 2.0 Flash (fast and capable)
- **Fallback**: Automatic graceful degradation to rule-based responses
- **Quota Handling**: User-friendly messages when limits are reached

## Testing the AI Integration:

Once your API key is configured, complex queries will use Gemini AI:
- "Can you recommend some good wireless earbuds for under 3000 rupees?"
- "I'm having trouble with my recent purchase, can you help me understand the process?"
- "What are some gift ideas for electronics under 5000 rupees?"

## Quota Management:
- **Free Tier**: Limited requests per day/minute
- **Rate Limits**: Automatic retry with backoff
- **Graceful Fallback**: Continues working with basic responses
- **User Communication**: Clear messages about contacting support when AI is unavailable

## Troubleshooting:
- **403/429 Errors**: Check quota usage and billing status
- **Invalid Key**: Verify API key format (starts with "AIzaSy")
- **Model Unavailable**: Code automatically tries alternative models

Your chatbot now uses Google's Gemini AI with intelligent quota management! 🚀