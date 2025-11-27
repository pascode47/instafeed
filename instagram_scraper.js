#!/usr/bin/env node
/**
 * Instagram Public Profile Scraper (Node.js version)
 * A simple, low-maintenance way to get Instagram posts without API authentication.
 *
 * This script scrapes public Instagram profiles and caches the data locally.
 * Run as a weekly cron job to keep data fresh.
 */

const https = require('https');
const fs = require('fs').promises;
const path = require('path');

class InstagramScraper {
    constructor(cacheFile = 'instagram_cache.json', cacheDurationHours = 168) {
        this.cacheFile = cacheFile;
        this.cacheDuration = cacheDurationHours * 60 * 60 * 1000; // Convert to milliseconds
    }

    async loadCache() {
        try {
            const cacheData = JSON.parse(await fs.readFile(this.cacheFile, 'utf8'));
            const cacheTime = new Date(cacheData.timestamp);
            if (Date.now() - cacheTime.getTime() < this.cacheDuration) {
                return cacheData;
            }
        } catch (error) {
            // Cache doesn't exist or is invalid
        }
        return null;
    }

    async saveCache(data) {
        const cacheData = {
            timestamp: new Date().toISOString(),
            data: data
        };
        await fs.writeFile(this.cacheFile, JSON.stringify(cacheData, null, 2));
    }

    async makeRequest(url) {
        return new Promise((resolve, reject) => {
            const req = https.get(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                }
            }, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    if (res.statusCode === 200) {
                        resolve(data);
                    } else {
                        reject(new Error(`HTTP ${res.statusCode}`));
                    }
                });
            });

            req.on('error', reject);
            req.setTimeout(10000, () => {
                req.destroy();
                reject(new Error('Request timeout'));
            });
        });
    }

    extractJsonFromHtml(html) {
        const jsonPattern = /window\._sharedData\s*=\s*({.+?});/;
        const match = html.match(jsonPattern);

        if (match) {
            try {
                return JSON.parse(match[1]);
            } catch (error) {
                console.error('Error parsing JSON from HTML:', error.message);
            }
        }
        return null;
    }

    parsePostData(postData) {
        try {
            let imageUrl;

            // Handle different post types
            if (postData.carousel_media) {
                // Carousel post - use first image
                const media = postData.carousel_media[0];
                imageUrl = media.image_versions2?.candidates?.[0]?.url;
            } else {
                // Single image/video
                imageUrl = postData.image_versions2?.candidates?.[0]?.url;
            }

            return {
                id: postData.id,
                caption: postData.caption?.text || '',
                image_url: imageUrl,
                timestamp: new Date(postData.taken_at * 1000).toISOString(),
                permalink: `https://instagram.com/p/${postData.code}`,
                likes: postData.like_count || 0,
                comments: postData.comment_count || 0
            };
        } catch (error) {
            console.error('Error parsing post data:', error);
            return null;
        }
    }

    async scrapeProfile(username, maxPosts = 10) {
        console.log(`Scraping Instagram profile: @${username}`);

        // Check cache first
        const cache = await this.loadCache();
        if (cache && cache.data.username === username) {
            console.log('Using cached data');
            return cache.data.posts;
        }

        const url = `https://www.instagram.com/${username}/`;

        try {
            // Add delay to be respectful
            await new Promise(resolve => setTimeout(resolve, 2000));

            const html = await this.makeRequest(url);
            const data = this.extractJsonFromHtml(html);

            if (!data) {
                console.error('Could not extract data from Instagram page');
                return [];
            }

            // Navigate to user data
            let userData;
            try {
                userData = data.entry_data.ProfilePage[0].graphql.user;
            } catch (error) {
                console.error('Could not find user data in response');
                return [];
            }

            // Check if profile is private
            if (userData.is_private) {
                console.log(`Profile @${username} is private`);
                return [];
            }

            // Extract posts
            const posts = [];
            const edges = userData.edge_owner_to_timeline_media?.edges || [];

            for (const edge of edges.slice(0, maxPosts)) {
                const postData = this.parsePostData(edge.node);
                if (postData) {
                    posts.push(postData);
                }
            }

            // Cache the results
            const cacheData = {
                username: username,
                posts: posts,
                scraped_at: new Date().toISOString()
            };
            await this.saveCache(cacheData);

            console.log(`Successfully scraped ${posts.length} posts`);
            return posts;

        } catch (error) {
            console.error('Error scraping profile:', error.message);
            return [];
        }
    }
}

// CLI interface
async function main() {
    const args = process.argv.slice(2);

    if (args.length === 0) {
        console.log('Usage: node instagram_scraper.js <username> [options]');
        console.log('Options:');
        console.log('  --max-posts <number>    Maximum posts to retrieve (default: 10)');
        console.log('  --cache-file <file>     Cache file path (default: instagram_cache.json)');
        console.log('  --output <file>         Output JSON file (optional)');
        process.exit(1);
    }

    const username = args[0];
    let maxPosts = 10;
    let cacheFile = 'instagram_cache.json';
    let outputFile = null;

    for (let i = 1; i < args.length; i++) {
        switch (args[i]) {
            case '--max-posts':
                maxPosts = parseInt(args[++i]);
                break;
            case '--cache-file':
                cacheFile = args[++i];
                break;
            case '--output':
                outputFile = args[++i];
                break;
        }
    }

    const scraper = new InstagramScraper(cacheFile);
    const posts = await scraper.scrapeProfile(username, maxPosts);

    if (outputFile) {
        await fs.writeFile(outputFile, JSON.stringify(posts, null, 2));
        console.log(`Results saved to ${outputFile}`);
    } else {
        console.log(JSON.stringify(posts, null, 2));
    }
}

// Export for use as module
module.exports = InstagramScraper;

// Run CLI if called directly
if (require.main === module) {
    main().catch(console.error);
}
