FROM node:22.22.3-bookworm-slim AS client
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json .postcssrc.json tsconfig.json tsconfig.app.json ./
COPY src/ src/
COPY public/ public/
RUN CI=true NG_BUILD_MAX_WORKERS=2 npm run build:api

FROM mcr.microsoft.com/dotnet/sdk:10.0-noble AS server
WORKDIR /src
COPY server/CustomerAccount.Api.csproj server/
RUN dotnet restore server/CustomerAccount.Api.csproj
COPY server/ server/
COPY src/app/features/order/data-access/order.json src/app/features/order/data-access/
COPY public/documents/invoice-demo.pdf public/documents/
RUN dotnet publish server/CustomerAccount.Api.csproj --no-restore -c Release -o /publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble
WORKDIR /app
COPY --from=server /publish/ ./
COPY --from=client /src/dist/customer-account/browser/ wwwroot/
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "CustomerAccount.Api.dll"]
