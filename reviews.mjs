export default async () => {
  const token = process.env.NETLIFY_AUTH_TOKEN;
  const siteId = process.env.NETLIFY_SITE_ID;
  if (!token || !siteId) {
    return new Response(JSON.stringify({ error: "Review service is not configured." }), { status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  }
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
  try {
    const formsResponse = await fetch(`https://api.netlify.com/api/v1/sites/${siteId}/forms`, { headers });
    if (!formsResponse.ok) throw new Error(`Netlify forms request failed: ${formsResponse.status}`);
    const forms = await formsResponse.json();
    const form = forms.find(item => item.name === "customer-review");
    if (!form) return new Response("[]", { headers: { "content-type": "application/json", "cache-control": "no-store" } });
    const submissionsResponse = await fetch(`https://api.netlify.com/api/v1/forms/${form.id}/submissions?per_page=100`, { headers });
    if (!submissionsResponse.ok) throw new Error(`Netlify submissions request failed: ${submissionsResponse.status}`);
    const submissions = await submissionsResponse.json();
    const reviews = submissions
      .filter(item => item.state !== "spam" && item.data?.permission_to_publish === "yes" && item.data?.customer_name && item.data?.rating && item.data?.review)
      .map(item => ({ name: item.data.customer_name, rating: item.data.rating, review: item.data.review, created_at: item.created_at }))
      .sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    return new Response(JSON.stringify(reviews), { status: 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Live reviews error:", error);
    return new Response(JSON.stringify({ error: "Could not retrieve reviews." }), { status: 502, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  }
};
