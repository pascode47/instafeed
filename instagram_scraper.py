#!/usr/bin/env python3
"""
Instagram Public Profile Scraper
A simple, low-maintenance way to get Instagram posts without API authentication.

This script scrapes public Instagram profiles and caches the data locally.
Run as a weekly cron job to keep data fresh.
"""

import requests
import json
import time
import os
from datetime import datetime, timedelta
from urllib.parse import urljoin, urlparse
import re

class InstagramScraper:
    def __init__(self, cache_file='instagram_cache.json', cache_duration_hours=168):  # 7 days
        self.cache_file = cache_file
        self.cache_duration = timedelta(hours=cache_duration_hours)
        self.session = requests.Session()

        # Set user agent to avoid blocking
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        })

    def _load_cache(self):
        """Load cached data if it exists and is fresh"""
        if not os.path.exists(self.cache_file):
            return None

        try:
            with open(self.cache_file, 'r', encoding='utf-8') as f:
                cache_data = json.load(f)

            cache_time = datetime.fromisoformat(cache_data['timestamp'])
            if datetime.now() - cache_time < self.cache_duration:
                return cache_data
        except (json.JSONDecodeError, KeyError, ValueError):
            pass

        return None

    def _save_cache(self, data):
        """Save data to cache"""
        cache_data = {
            'timestamp': datetime.now().isoformat(),
            'data': data
        }

        with open(self.cache_file, 'w', encoding='utf-8') as f:
            json.dump(cache_data, f, indent=2, ensure_ascii=False)

    def _extract_json_from_html(self, html):
        """Extract JSON data from Instagram's HTML"""
        # Look for the JSON data in script tags
        json_pattern = r'window\._sharedData\s*=\s*({.+?});'
        match = re.search(json_pattern, html)

        if match:
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                pass

        return None

    def _parse_post_data(self, post_data):
        """Parse individual post data from Instagram's JSON"""
        try:
            # Handle different post types
            if 'carousel_media' in post_data:
                # Carousel post - use first image
                media = post_data['carousel_media'][0]
                image_url = media.get('image_versions2', {}).get('candidates', [{}])[0].get('url')
            else:
                # Single image/video
                image_url = post_data.get('image_versions2', {}).get('candidates', [{}])[0].get('url')

            return {
                'id': post_data.get('id'),
                'caption': post_data.get('caption', {}).get('text', ''),
                'image_url': image_url,
                'timestamp': datetime.fromtimestamp(post_data.get('taken_at', 0)).isoformat(),
                'permalink': f"https://instagram.com/p/{post_data.get('code')}",
                'likes': post_data.get('like_count', 0),
                'comments': post_data.get('comment_count', 0)
            }
        except Exception as e:
            print(f"Error parsing post: {e}")
            return None

    def scrape_profile(self, username, max_posts=10):
        """
        Scrape public Instagram profile

        Args:
            username: Instagram username (without @)
            max_posts: Maximum number of posts to retrieve

        Returns:
            List of post dictionaries
        """
        print(f"Scraping Instagram profile: @{username}")

        # Check cache first
        cache = self._load_cache()
        if cache and cache['data'].get('username') == username:
            print("Using cached data")
            return cache['data']['posts']

        url = f"https://www.instagram.com/{username}/"

        try:
            # Add delay to be respectful
            time.sleep(2)

            response = self.session.get(url)
            response.raise_for_status()

            # Extract JSON data from HTML
            data = self._extract_json_from_html(response.text)

            if not data:
                print("Could not extract data from Instagram page")
                return []

            # Navigate to user data
            try:
                user_data = data['entry_data']['ProfilePage'][0]['graphql']['user']
            except (KeyError, IndexError):
                print("Could not find user data in response")
                return []

            # Check if profile is private
            if user_data.get('is_private'):
                print(f"Profile @{username} is private")
                return []

            # Extract posts
            posts = []
            edges = user_data.get('edge_owner_to_timeline_media', {}).get('edges', [])

            for edge in edges[:max_posts]:
                post_data = self._parse_post_data(edge['node'])
                if post_data:
                    posts.append(post_data)

            # Cache the results
            cache_data = {
                'username': username,
                'posts': posts,
                'scraped_at': datetime.now().isoformat()
            }
            self._save_cache(cache_data)

            print(f"Successfully scraped {len(posts)} posts")
            return posts

        except requests.RequestException as e:
            print(f"Request error: {e}")
            return []
        except Exception as e:
            print(f"Unexpected error: {e}")
            return []

def main():
    """Main function for command line usage"""
    import argparse

    parser = argparse.ArgumentParser(description='Scrape Instagram profile')
    parser.add_argument('username', help='Instagram username (without @)')
    parser.add_argument('--max-posts', type=int, default=10, help='Maximum posts to retrieve')
    parser.add_argument('--cache-file', default='instagram_cache.json', help='Cache file path')
    parser.add_argument('--output', help='Output JSON file (optional)')

    args = parser.parse_args()

    scraper = InstagramScraper(cache_file=args.cache_file)
    posts = scraper.scrape_profile(args.username, args.max_posts)

    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            json.dump(posts, f, indent=2, ensure_ascii=False)
        print(f"Results saved to {args.output}")
    else:
        print(json.dumps(posts, indent=2, ensure_ascii=False))

if __name__ == '__main__':
    main()
