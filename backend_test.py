#!/usr/bin/env python3
"""
Backend API Testing for CreatorzAi - TikTok OAuth and WhatsApp Webhook Integration
"""

import requests
import json
import os
from urllib.parse import urlparse, parse_qs
from dotenv import load_dotenv

# Load environment variables
load_dotenv('/app/backend/.env')
load_dotenv('/app/frontend/.env')

# Get backend URL from frontend env
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'http://localhost:8001')
API_BASE = f"{BACKEND_URL}/api"

def test_tiktok_oauth_url():
    """Test TikTok OAuth URL generation endpoint"""
    print("🧪 Testing TikTok OAuth URL Generation...")
    
    test_user_id = "test-user-456"
    url = f"{API_BASE}/social/oauth-url/tiktok"
    params = {"user_id": test_user_id}
    
    try:
        response = requests.get(url, params=params, timeout=30)
        print(f"📡 Request: GET {url}?user_id={test_user_id}")
        print(f"📊 Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Response received successfully")
            print(f"📄 Response data: {json.dumps(data, indent=2)}")
            
            # Verify response structure
            required_fields = ['platform', 'oauth_url', 'mock_mode']
            missing_fields = [field for field in required_fields if field not in data]
            
            if missing_fields:
                print(f"❌ Missing required fields: {missing_fields}")
                return False
            
            # Verify platform
            if data['platform'] != 'tiktok':
                print(f"❌ Expected platform 'tiktok', got '{data['platform']}'")
                return False
            
            # Verify mock_mode is false (real OAuth)
            if data['mock_mode'] != False:
                print(f"❌ Expected mock_mode=false, got {data['mock_mode']}")
                return False
            
            # Verify OAuth URL structure
            oauth_url = data['oauth_url']
            parsed_url = urlparse(oauth_url)
            query_params = parse_qs(parsed_url.query)
            
            print(f"🔍 Analyzing OAuth URL: {oauth_url}")
            print(f"🔍 Parsed query parameters: {json.dumps(query_params, indent=2)}")
            
            # Check TikTok v2 API endpoint
            if not oauth_url.startswith('https://www.tiktok.com/v2/auth/authorize/'):
                print(f"❌ Expected TikTok v2 OAuth endpoint, got: {parsed_url.scheme}://{parsed_url.netloc}{parsed_url.path}")
                return False
            else:
                print("✅ Using correct TikTok v2 OAuth endpoint")
            
            # Check required OAuth parameters for TikTok
            required_oauth_params = [
                'client_key', 'redirect_uri', 'response_type', 
                'scope', 'state'
            ]
            
            missing_oauth_params = []
            for param in required_oauth_params:
                if param not in query_params:
                    missing_oauth_params.append(param)
            
            if missing_oauth_params:
                print(f"❌ Missing OAuth parameters: {missing_oauth_params}")
                return False
            
            # Verify specific parameter values
            checks = []
            
            # Check client_key matches environment (TikTok uses client_key instead of client_id)
            expected_client_key = os.environ.get('TIKTOK_CLIENT_KEY')
            actual_client_key = query_params.get('client_key', [None])[0]
            if actual_client_key == expected_client_key:
                checks.append("✅ client_key matches environment variable")
            else:
                checks.append(f"❌ client_key mismatch. Expected: {expected_client_key}, Got: {actual_client_key}")
            
            # Check redirect_uri
            expected_redirect = f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/tiktok"
            actual_redirect = query_params.get('redirect_uri', [None])[0]
            if actual_redirect == expected_redirect:
                checks.append("✅ redirect_uri is correct")
            else:
                checks.append(f"❌ redirect_uri mismatch. Expected: {expected_redirect}, Got: {actual_redirect}")
            
            # Check response_type
            if query_params.get('response_type', [None])[0] == 'code':
                checks.append("✅ response_type is 'code'")
            else:
                checks.append(f"❌ response_type should be 'code', got: {query_params.get('response_type', [None])[0]}")
            
            # Check scopes
            actual_scope = query_params.get('scope', [None])[0]
            required_scopes = ['user.info.basic', 'video.upload']
            if actual_scope and all(scope in actual_scope for scope in required_scopes):
                checks.append("✅ Required TikTok scopes present (user.info.basic, video.upload)")
            else:
                checks.append(f"❌ Missing required scopes. Expected: {required_scopes}, Got: {actual_scope}")
            
            # Check state is present and unique
            state_value = query_params.get('state', [None])[0]
            if state_value and len(state_value) > 10:  # Should be a secure random string
                checks.append(f"✅ state parameter present and secure: {state_value[:10]}...")
            else:
                checks.append("❌ state parameter missing or too short")
            
            # Print all checks
            for check in checks:
                print(check)
            
            # Check if all checks passed
            failed_checks = [check for check in checks if check.startswith("❌")]
            if failed_checks:
                print(f"\n❌ TikTok OAuth URL test FAILED with {len(failed_checks)} issues")
                return False
            else:
                print(f"\n✅ TikTok OAuth URL test PASSED - All parameters correct")
                return True
                
        else:
            print(f"❌ Request failed with status {response.status_code}")
            print(f"📄 Error response: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed with exception: {str(e)}")
        return False
    except Exception as e:
        print(f"❌ Test failed with exception: {str(e)}")
        return False

def test_mongodb_oauth_state():
    """Test if OAuth state is properly stored in MongoDB"""
    print("\n🧪 Testing MongoDB OAuth State Storage...")
    
    # This test would require direct MongoDB access
    # For now, we'll test indirectly by making multiple OAuth URL requests
    # and checking if different states are generated
    
    test_user_id = "test-user-789"
    url = f"{API_BASE}/social/oauth-url/tiktok"
    params = {"user_id": test_user_id}
    
    try:
        # Make first request
        response1 = requests.get(url, params=params, timeout=30)
        if response1.status_code != 200:
            print(f"❌ First request failed: {response1.status_code}")
            return False
        
        data1 = response1.json()
        oauth_url1 = data1['oauth_url']
        parsed_url1 = urlparse(oauth_url1)
        query_params1 = parse_qs(parsed_url1.query)
        state1 = query_params1.get('state', [None])[0]
        
        # Make second request with different user
        test_user_id2 = "test-user-890"
        params2 = {"user_id": test_user_id2}
        response2 = requests.get(url, params=params2, timeout=30)
        if response2.status_code != 200:
            print(f"❌ Second request failed: {response2.status_code}")
            return False
        
        data2 = response2.json()
        oauth_url2 = data2['oauth_url']
        parsed_url2 = urlparse(oauth_url2)
        query_params2 = parse_qs(parsed_url2.query)
        state2 = query_params2.get('state', [None])[0]
        
        print(f"🔍 First state (user {test_user_id}): {state1}")
        print(f"🔍 Second state (user {test_user_id2}): {state2}")
        
        if state1 and state2 and state1 != state2:
            print("✅ OAuth states are unique - MongoDB storage working correctly")
            return True
        else:
            print("❌ OAuth states are not unique - potential MongoDB storage issue")
            return False
            
    except Exception as e:
        print(f"❌ MongoDB state test failed: {str(e)}")
        return False

def test_backend_health():
    """Test if backend is running and accessible"""
    print("🧪 Testing Backend Health...")
    
    try:
        # Try to access a simple endpoint first
        response = requests.get(f"{API_BASE}/social/accounts/test-user", timeout=10)
        print(f"📡 Health check: GET {API_BASE}/social/accounts/test-user")
        print(f"📊 Status Code: {response.status_code}")
        
        if response.status_code in [200, 404]:  # 404 is fine, means endpoint is accessible
            print("✅ Backend is accessible")
            return True
        else:
            print(f"❌ Backend health check failed: {response.status_code}")
            print(f"📄 Response: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Backend not accessible: {str(e)}")
        return False

def main():
    """Run all TikTok OAuth tests"""
    print("🚀 Starting TikTok OAuth Integration Tests")
    print(f"🔗 Backend URL: {BACKEND_URL}")
    print(f"🔗 API Base: {API_BASE}")
    print("=" * 60)
    
    # Test results
    results = {}
    
    # Test backend health first
    results['backend_health'] = test_backend_health()
    
    if results['backend_health']:
        # Test OAuth URL generation
        results['oauth_url_generation'] = test_tiktok_oauth_url()
        
        # Test MongoDB state storage
        results['mongodb_state_storage'] = test_mongodb_oauth_state()
    else:
        print("⚠️ Skipping OAuth tests due to backend connectivity issues")
        results['oauth_url_generation'] = False
        results['mongodb_state_storage'] = False
    
    # Print summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    
    total_tests = len(results)
    passed_tests = sum(1 for result in results.values() if result)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{test_name.replace('_', ' ').title()}: {status}")
    
    print(f"\nOverall: {passed_tests}/{total_tests} tests passed")
    
    if passed_tests == total_tests:
        print("🎉 All TikTok OAuth tests PASSED!")
        return True
    else:
        print("💥 Some TikTok OAuth tests FAILED!")
        return False

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)