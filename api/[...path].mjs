import { createApiHandler } from '../api.mjs'

const handleApiRequest = createApiHandler()

export default async function handler(request, response) {
  return handleApiRequest(request, response)
}
