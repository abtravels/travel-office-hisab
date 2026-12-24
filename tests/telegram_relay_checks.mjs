import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const source = html.slice(html.indexOf("function tgRelayWhy("), html.indexOf("function tgSend("));
async function scenario(replies, ok) {
  const waits = [], recipients = [], bodies = [];
  const ctx = vm.createContext({
    AbortSignal, tgRelayUrl: () => "",
    setTimeout(fn, ms) { waits.push(ms); fn(); },
    async fetch(_, {body}) {
      const b = JSON.parse(body);
      recipients.push(b.chats); bodies.push(b);
      assert.ok(replies.length);
      const [status, result] = replies.shift();
      return new Response(JSON.stringify(result), {status});
    }
  });
  const pending = vm.runInContext(source + '\ntgPost({chats:["1","2"]},0)', ctx);
  if(ok) assert.equal(await pending, true);
  else await assert.rejects(pending);
  assert.equal(replies.length, 0);
  return {waits, recipients, bodies};
}
const transient = [502,{sent:["1"],failed:["2"],errors:["Telegram sendMessage failed: 522"]}];
const timeout = [502,{sent:[],failed:["2"],errors:["The operation was aborted due to timeout"]}];
const recovered = await scenario([transient, timeout, [200,{ok:true}]], true);
assert.deepEqual(recovered.recipients, [["1","2"],["2"],["2"]]);
assert.deepEqual(recovered.waits, [15000,90000]);
/* v4.25: Telegram ke failed chats dobara jate hain, magar Discord dobara nahi (tg_only) */
assert.equal(recovered.bodies[0].tg_only, undefined, "pehli koshish mein Discord bhi jata he");
assert.equal(recovered.bodies[1].tg_only, true, "Telegram retry Discord ko dobara bhejta he");
assert.equal(recovered.bodies[2].tg_only, true, "Telegram retry Discord ko dobara bhejta he");
assert.equal((await scenario(Array(4).fill(timeout), false)).waits.length, 3);
assert.deepEqual((await scenario([[403,{error:"origin"}]],false)).waits, []);
/* v4.25: purana worker Discord ke ok par ok:true bhejta tha magar failed chats thay —
   ab bhi retry hona chahiye (warna Telegram chup chaap chhoot jata he). */
const legacy = await scenario([[200,{ok:true,sent:["1"],failed:["2"],errors:["The operation was aborted due to timeout"]}], [200,{ok:true}]], true);
assert.deepEqual(legacy.recipients, [["1","2"],["2"]]);
assert.equal(legacy.bodies[1].tg_only, true, "legacy ok:true retry must be Telegram-only");
console.log("Telegram relay retry checks passed");
