import {group,batch} from './kit.js';
import {shell} from './shell.js';
import {service} from './service.js';
import {furnish} from './rooms.js';
export function model(){const root=group(null,'A12');shell(root);furnish(root);service(root);return batch(root)}
