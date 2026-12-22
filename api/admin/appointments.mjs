import { createApiHandler } from '../../api.mjs'

const handle = createApiHandler()
export default function appointments(request, response) { return handle(request, response) }
