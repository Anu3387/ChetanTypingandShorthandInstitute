import { toHash } from './nav.js';
export default ({ href, ...p }) => <a href={toHash(href)} {...p} />;
