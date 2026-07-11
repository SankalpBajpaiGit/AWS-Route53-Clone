FROM node:18-alpine

WORKDIR /app

# Copy package configurations
COPY package*.json ./

# Install packages
RUN npm install

# Copy frontend source code
COPY . .

# Set environment variable during build
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

# Build the Next.js production output
RUN npm run build

EXPOSE 3000

# Start server
CMD ["npm", "start"]
