FROM node:24-alpine
WORKDIR /app
COPY db.mjs server.mjs schema.sql ./
COPY scripts/seed.mjs ./scripts/
COPY public ./public
RUN mkdir /app/data && chown node /app/data
USER node
ENV HOST=0.0.0.0 PORT=4317
VOLUME ["/app/data"]
EXPOSE 4317
CMD ["node","server.mjs"]
