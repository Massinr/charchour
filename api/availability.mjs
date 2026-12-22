import { createApiHandler } from '../api.mjs'

const handle = createApiHandler()
export default function availability(request, response) { return handle(request, response) }
