import workflow from "@/lib/docs/n8n-example-workflow.json";

/** Download of the example n8n workflow shown in the guide (same file, so they never drift). */
export function GET() {
  return new Response(JSON.stringify(workflow, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="review-requests-n8n-workflow.json"',
    },
  });
}
