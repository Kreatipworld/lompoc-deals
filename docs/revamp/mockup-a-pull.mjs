import { neon } from "@neondatabase/serverless";
import { writeFileSync } from "node:fs";
const sql = neon(process.env.DATABASE_URL);
const q = (t, p=[]) => sql.query(t, p);
const biz = await q(`select b.id,b.name,b.slug,b.address,b.lat,b.lng,b.cover_url,b.logo_url,b.hours_json,b.hours_source,b.seo_descriptor,b.description,
  c.name cat, c.slug cat_slug, b.plan_override,
  exists(select 1 from subscriptions s join users u on u.id=s.user_id where u.id=b.owner_user_id and s.status in ('active','trialing') and s.tier in ('standard','premium')) paid,
  (select count(*) from businesses) total
  from businesses b left join categories c on c.id=b.category_id where b.status='approved' order by b.name`);
const members = biz.filter(b=>b.paid||b.plan_override);
const events = await q(`select e.id,e.title,e.location,e.image_url,e.category,e.starts_at,e.ends_at,b.name biz from events e left join businesses b on b.id=e.business_id where e.status='approved' and e.starts_at > now() - interval '6 hours' and e.starts_at < now() + interval '10 days' order by e.starts_at limit 30`);
const deals = await q(`select d.id,d.type,d.title,d.discount_text,d.image_url,d.expires_at,b.name biz,b.slug,b.logo_url,b.cover_url from deals d join businesses b on b.id=d.business_id where b.status='approved' and d.paused=false and d.starts_at<=now() and d.expires_at>now() order by d.created_at desc limit 20`);
const news = await q(`select slug,title,excerpt,image_url,category,published_at from blog_posts where status='published' order by published_at desc limit 6`);
const sales = await q(`select count(*)::int n from sale_listings where status in ('active','approved')`).catch(()=>[{n:0}]);
const stats = await q(`select (select count(*) from businesses where status='approved')::int businesses,(select count(*) from deals d join businesses b on b.id=d.business_id where b.status='approved' and d.paused=false and d.expires_at>now())::int deals,(select count(*) from events where status='approved' and starts_at>now())::int events`);
const withHours = biz.filter(b=>b.hours_json).length;
writeFileSync(new URL('./data.json', import.meta.url), JSON.stringify({pulled:new Date().toISOString(), stats:stats[0], withHours, sales:sales[0].n, biz, members, events, deals, news},null,0));
console.log({approved:biz.length, members:members.length, withHours, events:events.length, deals:deals.length, news:news.length, sales:sales[0].n});
console.log(JSON.stringify(biz.find(b=>b.hours_json)?.hours_json).slice(0,300));
console.log(members.map(m=>m.name).join(' | '));
