import { createApiHandler } from '../../api.mjs'

const handle = createApiHandler()
export default function complete(request, response) { return handle(request, response) }
