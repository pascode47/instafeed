import React, { useState, useEffect } from 'react';

function InstagramFeed() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);



  useEffect(() => {
    fetchInstagramPosts();
  }, []);

  const fetchInstagramPosts = async () => {
    try {
      console.log('Fetching Instagram posts from API...');
      // Call the backend API with real Instagram data
      const response = await fetch('http://localhost:3001/api/instagram/posts');
      console.log('API response status:', response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('API response data:', data);

      if (data.success && data.posts && data.posts.length > 0) {
        console.log('Setting posts:', data.posts.length, 'posts found');
        setPosts(data.posts);
        setLoading(false);
      } else {
        // Fallback to mock data if API fails or returns no posts
        console.warn('API returned success=false or no posts, using fallback data:', data.error);
        const mockApiResponse = [
          {
            id: '1',
            media_url: 'https://via.placeholder.com/400x400/E8F4FD/1976D2?text=School+Assembly',
            caption: '🎓 School assembly today! Our students showcased amazing talents and creativity. So proud of our young performers! #SchoolPride #TalentShow',
            timestamp: '2025-01-20T09:00:00+0000',
            permalink: 'https://instagram.com/p/demo1'
          },
          {
            id: '2',
            media_url: 'https://via.placeholder.com/400x400/F3E5F5/7B1FA2?text=Science+Fair',
            caption: '🏆 Science Fair winners! Congratulations to all participants for their innovative projects and dedication to learning. #ScienceFair #STEM',
            timestamp: '2025-01-18T14:30:00+0000',
            permalink: 'https://instagram.com/p/demo2'
          },
          {
            id: '3',
            media_url: 'https://via.placeholder.com/400x400/E8F5E8/388E3C?text=Reading+Challenge',
            caption: '📚 Reading challenge completed! Our students read over 1000 books this month. Keep up the great work, bookworms! #ReadingChallenge #Literacy',
            timestamp: '2025-01-15T11:00:00+0000',
            permalink: 'https://instagram.com/p/demo3'
          }
        ];
        setPosts(mockApiResponse);
        setLoading(false);
      }

    } catch (err) {
      console.error('Error loading Instagram posts:', err);
      setError(`Failed to load Instagram posts: ${err.message}`);
      setLoading(false);
    }
  };



  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '20px' }}>
        <div>Loading Instagram feed...</div>
        <div style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
          (This would normally fetch from Instagram Graph API)
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '20px', color: 'red' }}>
        Error: {error}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>
        School Instagram Feed
      </h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '20px'
      }}>
        {posts.map(post => (
          <div
            key={post.id}
            style={{
              border: '1px solid #ddd',
              borderRadius: '8px',
              overflow: 'hidden',
              backgroundColor: 'white',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            <img
              src={post.media_url}
              alt={post.caption}
              style={{
                width: '100%',
                height: '250px',
                objectFit: 'cover'
              }}
            />

            <div style={{ padding: '15px' }}>
              <p style={{
                margin: '0 0 10px 0',
                fontSize: '14px',
                lineHeight: '1.4',
                color: '#333'
              }}>
                {post.caption}
              </p>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '12px',
                color: '#666'
              }}>
                <span>
                  {new Date(post.timestamp).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </span>

                <a
                  href={post.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: '#007bff',
                    textDecoration: 'none'
                  }}
                >
                  View on Instagram →
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{
        marginTop: '30px',
        padding: '20px',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        border: '1px solid #dee2e6'
      }}>
        <h3 style={{ marginTop: '0', color: '#495057' }}>
          🚀 Next Steps for Real Integration
        </h3>
        <ol style={{ color: '#495057', lineHeight: '1.6' }}>
          <li>Convert your Instagram account to a Business account</li>
          <li>Connect it to a Facebook Page</li>
          <li>Create a Facebook Developer app</li>
          <li>Generate access tokens securely</li>
          <li>Implement backend API to handle Instagram Graph API calls</li>
          <li>Replace mock data with real API responses</li>
        </ol>

        <p style={{ marginBottom: '0', fontWeight: 'bold', color: '#007bff' }}>
          Check the README.md file for detailed setup instructions!
        </p>
      </div>
    </div>
  );
}

export default InstagramFeed;
