const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Store these securely in environment variables
const ACCESS_TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN || 'EAAJZBkUaU3hMBQNOlsrKvBGWA4DivjkqDkcoOoIajoQAsJFIwRXVgZC0NGWDVGUTawQCCZCKJFS80XtZASSka2zijZAwfZBjEIsdNIPWUoMMKoFdESUYiaM1wsUvgzSaIJt6tL9F4xmsORuLI7Mfntzjl6K0jkqMzNJrASwt8IareZCQJZBmUf0iTGgYZAeZCs';
const ACCOUNT_ID = process.env.INSTAGRAM_ACCOUNT_ID || '17841478566143668';

// Instagram API endpoint
app.get('/api/instagram/posts', async (req, res) => {
  try {
    // First, get the list of media IDs
    const mediaResponse = await axios.get(
      `https://graph.facebook.com/v18.0/${ACCOUNT_ID}/media`,
      {
        params: {
          access_token: ACCESS_TOKEN,
          fields: 'id,media_url,caption,timestamp,permalink'
        }
      }
    );

    // Get detailed info for each post (limit to last 10 posts)
    const posts = await Promise.all(
      mediaResponse.data.data.slice(0, 10).map(async (post) => {
        try {
          const detailResponse = await axios.get(
            `https://graph.facebook.com/v18.0/${post.id}`,
            {
              params: {
                access_token: ACCESS_TOKEN,
                fields: 'id,media_url,caption,timestamp,permalink,media_type'
              }
            }
          );
          return detailResponse.data;
        } catch (error) {
          console.error(`Error fetching post ${post.id}:`, error.message);
          return post; // Return basic info if detailed fetch fails
        }
      })
    );

    res.json({ posts, success: true });
  } catch (error) {
    console.error('Instagram API Error:', error.response?.data || error.message);

    // Return mock data for development/testing
    const mockPosts = [
      {
        id: '1',
        media_url: 'https://via.placeholder.com/400x400/FF6B6B/FFFFFF?text=School+Event+1',
        caption: '🎓 Exciting day at school! Our students participated in the annual science fair and won first place! #SchoolPride #ScienceFair',
        timestamp: '2025-01-15T10:00:00Z',
        permalink: 'https://instagram.com/p/mock1',
        media_type: 'IMAGE'
      },
      {
        id: '2',
        media_url: 'https://via.placeholder.com/400x400/4ECDC4/FFFFFF?text=School+Event+2',
        caption: '🏆 Congratulations to our basketball team for winning the regional championship! Hard work and dedication paid off. #Champions #Basketball',
        timestamp: '2025-01-10T14:30:00Z',
        permalink: 'https://instagram.com/p/mock2',
        media_type: 'IMAGE'
      }
    ];

    res.json({
      posts: mockPosts,
      success: false,
      error: 'Using mock data - configure API tokens for real data',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    instagram: {
      access_token_configured: !!ACCESS_TOKEN,
      account_id_configured: !!ACCOUNT_ID
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 Instagram API configured: ${!!ACCESS_TOKEN && !!ACCOUNT_ID ? 'YES' : 'NO (using mock data)'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
});
