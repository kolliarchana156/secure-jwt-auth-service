# Secure JWT Authentication Service

A secure, stateless authentication API built with Node.js, Express, and PostgreSQL. Features RSA-2048 signed JWTs, refresh tokens, rate limiting, and password hashing.

## Features

- **RSA-2048 Asymmetric Encryption**: Access tokens signed with a private key and verified with a public key.
- **Refresh Token Rotation**: Secure token lifecycle management.
- **Rate Limiting**: Protects login endpoint from brute-force attacks.
- **Dockerized**: Fully containerized application and database.
- **Security Best Practices**: Password hashing with bcrypt, secure key storage.

## Prerequisites

- Docker and Docker Compose
- Node.js (for local development/testing scripts)
- Git
- OpenSSL (for key generation)

## Setup

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/Srikar-jayanthi/secure-jwt-auth-service.git
    cd secure-jwt-auth-service
    ```

2.  **Generate RSA Keys:**
    Run the generation script to create `keys/private.pem` and `keys/public.pem`.
    ```bash
    ./generate-keys.sh
    ```

3.  **Environment Configuration:**
    Copy `.env.example` to `.env` (already done by default usually, but good practice).
    ```bash
    cp .env.example .env
    ```

4.  **Start Services:**
    Build and start the Docker containers.
    ```bash
    docker-compose up --build
    ```
    The API will be available at `http://localhost:3000`.

## API Endpoints

- **POST /auth/register**: Register a new user.
- **POST /auth/login**: Login and receive Access & Refresh tokens.
- **POST /auth/refresh**: Refresh an expired access token.
- **POST /auth/logout**: Logout (revoke refresh token).
- **GET /api/profile**: Get user profile (Protected).
- **GET /api/verify-token**: Verify access token validity.

## Testing

Run the included test script to verify the full authentication flow. Ensure the application is running first.

```bash
chmod +x test-auth-flow.sh
./test-auth-flow.sh
```

## Structure

- `src/`: Application source code.
- `keys/`: RSA keys (excluded from git).
- `db/`: Database initialization scripts.
