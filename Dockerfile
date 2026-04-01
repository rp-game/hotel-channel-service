FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN npm install

RUN apk add --no-cache git

RUN npm install https://github.com/rp-game/hotel_contracts.git#v0.1.562

COPY . .

RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src/casbin/model ./src/casbin/model
COPY --from=builder /app/src/cms/proto ./dist/cms/proto
COPY --from=builder /app/src/onboarding/export/templates ./src/onboarding/export/templates

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
