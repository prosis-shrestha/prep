// client/src/App.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  const [url, setUrl] = useState('');
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch all saved websites on component mount
  useEffect(() => {
    fetchWebsites();
  }, []);

  const fetchWebsites = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/websites');
      setWebsites(response.data);
      setError('');
    } catch (err) {
      console.error("Error fetching websites:", err);
      setError('Failed to fetch saved websites.');
    } finally {
      setLoading(false);
    }
  };

  // Handle form submission to add a new website
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) {
      setError('Please enter a valid URL.');
      return;
    }

    let formattedUrl = url;
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }

    try {
      const response = await axios.post('/api/websites', { url: formattedUrl });
      const newWebsite = response.data;
      // The first variation is created by default on the backend
      const firstVariationId = newWebsite.variations[0]._id;

      // Generate secure proxy URL
      const proxyResponse = await axios.post(`/api/websites/${newWebsite._id}/proxy-url`, {
        variationId: firstVariationId
      });

      // Open the editor in a new tab with the secure URL
      window.open(proxyResponse.data.proxyUrl, '_blank');

      // Refresh the list on the homepage
      fetchWebsites();
      setUrl(''); // Clear input
    } catch (err) {
      console.error("Error adding website:", err);
      setError('Failed to add the website. It might already exist or the server is down.');
    }
  };

  const openEditor = (website) => {
    // For simplicity, we always open the first variation.
    // A more complex app would let you choose or create new variations.
    if (website.variations && website.variations.length > 0) {
      const firstVariationId = website.variations[0]._id;
      window.open(`/proxy/${website._id}/${firstVariationId}/${website.originalUrl}`, '_blank');
    } else {
      alert("This website has no variations to edit.");
    }
  };

  // --- Component Styles ---
  const styles = {
    container: {
      maxWidth: '800px',
      margin: '40px auto',
      padding: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#333',
      backgroundColor: '#f9f9f9',
      borderRadius: '8px',
      boxShadow: '0 4px 8px rgba(0,0,0,0.1)',


    },
    header: {
      textAlign: 'center',
      color: '#2c3e50',
      marginBottom: '30px'
    },
    form: {
      display: 'flex',
      marginBottom: '30px',
      gap: '10px'
    },
    input: {
      flex: 1,
      padding: '12px',
      fontSize: '16px',
      border: '1px solid #ddd',
      borderRadius: '4px',
      outline: 'none'
    },
    button: {
      padding: '12px 20px',
      fontSize: '16px',
      backgroundColor: '#3498db',
      color: 'white',
      border: 'none',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    listContainer: {
      height: '60vh',
      overflowY: 'scroll',
      marginTop: '20px'
    },
    listItem: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '15px',
      border: '1px solid #eee',
      borderRadius: '4px',
      marginBottom: '10px',
      backgroundColor: '#fff',

    },
    urlText: {
      flex: 1,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      marginRight: '15px'
    },
    editButton: {
      padding: '8px 15px',
      backgroundColor: '#2ecc71',
      color: 'white',
      border: 'none',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    error: {
      color: 'red',
      textAlign: 'center',
      marginBottom: '15px'
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>Proxy Visual Editor</h1>
      <p style={{ textAlign: 'center', color: '#7f8c8d', marginTop: '-20px', marginBottom: '30px' }}>
        Enter a website URL to start editing its text content.
      </p>
      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="e.g., example.com"
          style={styles.input}
        />
        <button type="submit" style={styles.button}>Start Editing</button>
      </form>

      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.listContainer}>
        <h2 style={{ color: '#34495e', borderBottom: '2px solid #eee', paddingBottom: '10px' }}>Previous Websites</h2>
        {loading ? (
          <p>Loading...</p>
        ) : websites.length > 0 ? (
          websites.map((site) => (
            <div key={site._id} style={styles.listItem}>
              <span style={styles.urlText} title={site.originalUrl}>{site.originalUrl}</span>
              <button onClick={() => openEditor(site)} style={styles.editButton}>
                Edit Variation
              </button>
            </div>
          ))
        ) : (
          <p>No websites added yet.</p>
        )}
      </div>
    </div>
  );
}

export default App;
