import next from "eslint-config-next";

const config = [...next, { ignores: [".next/**", "node_modules/**", "public/lost-at-sea/**"] }];
export default config;
