#!/bin/bash

# Configuration
API_URL="http://127.0.0.1:3000"
USERNAME="testuser_$(date +%s)"
EMAIL="testuser_$(date +%s)@example.com"
PASSWORD="Password123!"

echo "--- Starting Authentication Flow Test ---"

# 1. Register a new user
echo "1. Registering new user: $USERNAME"
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\": \"$USERNAME\", \"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}")

echo "Response: $REGISTER_RESPONSE"
USER_ID=$(echo $REGISTER_RESPONSE | jq -r '.id')

if [ "$USER_ID" == "null" ]; then
  echo "Registration failed!"
  exit 1
fi

# 2. Login to get tokens
echo -e "\n2. Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\": \"$USERNAME\", \"password\": \"$PASSWORD\"}")

echo "Response: $LOGIN_RESPONSE"
ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.access_token')
REFRESH_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.refresh_token')

if [ "$ACCESS_TOKEN" == "null" ]; then
  echo "Login failed!"
  exit 1
fi

echo "Access Token: ${ACCESS_TOKEN:0:20}..."
echo "Refresh Token: ${REFRESH_TOKEN:0:20}..."

# 3. Access protected route
echo -e "\n3. Accessing protected profile..."
PROFILE_RESPONSE=$(curl -s -X GET "$API_URL/api/profile" \
  -H "Authorization: Bearer $ACCESS_TOKEN")

echo "Response: $PROFILE_RESPONSE"
PROFILE_USERNAME=$(echo $PROFILE_RESPONSE | jq -r '.username')

if [ "$PROFILE_USERNAME" != "$USERNAME" ]; then
  echo "Profile access failed or username mismatch!"
  exit 1
fi

# 4. Refresh token
echo -e "\n4. Refreshing access token..."
REFRESH_RESPONSE=$(curl -s -X POST "$API_URL/auth/refresh" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\": \"$REFRESH_TOKEN\"}")

echo "Response: $REFRESH_RESPONSE"
NEW_ACCESS_TOKEN=$(echo $REFRESH_RESPONSE | jq -r '.access_token')

if [ "$NEW_ACCESS_TOKEN" == "null" ]; then
  echo "Token refresh failed!"
  exit 1
fi

echo "New Access Token: ${NEW_ACCESS_TOKEN:0:20}..."

# 5. Access profile with new token
echo -e "\n5. Accessing profile with new token..."
NEW_PROFILE_RESPONSE=$(curl -s -X GET "$API_URL/api/profile" \
  -H "Authorization: Bearer $NEW_ACCESS_TOKEN")

echo "Response: $NEW_PROFILE_RESPONSE"

# 6. Verify token (public endpoint)
echo -e "\n6. Verifying token..."
VERIFY_RESPONSE=$(curl -s -X GET "$API_URL/api/verify-token?token=$NEW_ACCESS_TOKEN")
echo "Response: $VERIFY_RESPONSE"
IS_VALID=$(echo $VERIFY_RESPONSE | jq -r '.valid')

if [ "$IS_VALID" != "true" ]; then
    echo "Token verification failed"
    exit 1
fi


# 7. Logout
echo -e "\n7. Logging out..."
LOGOUT_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API_URL/auth/logout" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\": \"$REFRESH_TOKEN\"}")

echo "Response Code: $LOGOUT_RESPONSE"

if [ "$LOGOUT_RESPONSE" != "204" ]; then
  echo "Logout failed!"
  exit 1
fi

# 8. Try to refresh again (should fail)
echo -e "\n8. verifying refresh token is revoked..."
FAIL_REFRESH_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API_URL/auth/refresh" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\": \"$REFRESH_TOKEN\"}")

echo "Response Code: $FAIL_REFRESH_RESPONSE"

if [ "$FAIL_REFRESH_RESPONSE" != "401" ]; then
  echo "Token revocation check failed! Expected 401, got $FAIL_REFRESH_RESPONSE"
  exit 1
fi

echo -e "\n--- Test Completed Successfully ---"
