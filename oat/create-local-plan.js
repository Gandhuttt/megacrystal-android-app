// Generate the local-only JMeter functional acceptance plan.
const fs = require('fs');
const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cases = [
  ['TC01 Registrasi pengguna uji', `def id = System.currentTimeMillis().toString(); vars.put('email', 'oat' + id + '@example.test'); vars.put('phone', '08' + id.takeRight(11)); check('POST', '/api/auth/register', [fullName:'OAT Local', email:vars.get('email'), phoneNumber:vars.get('phone'), password:'localpass123'], 201)`],
  ['TC02 Login kredensial valid', `def r = check('POST', '/api/auth/login', [email:vars.get('email'), password:'localpass123'], 200); if (r) { def token = r.data?.accessToken; if (!token) throw new Exception('Token tidak tersedia'); vars.put('token', token) }`],
  ['TC03 Login password salah', `check('POST', '/api/auth/login', [email:vars.get('email'), password:'salah'], 401)`],
  ['TC04 Login password kosong', `check('POST', '/api/auth/login', [email:vars.get('email'), password:''], 400)`],
  ['TC05 Katalog publik', `check('GET', '/api/products', null, 200)`],
  ['TC06 Orders tanpa token', `check('GET', '/api/orders', null, 401)`],
  ['TC07 Orders token tidak valid', `check('GET', '/api/orders', null, 401, 'invalid-token')`],
  ['TC08 Orders token valid', `check('GET', '/api/orders', null, 200, vars.get('token'))`],
  ['TC09 Batas kuantitas nol', `check('POST', '/api/orders', order(0), 400, vars.get('token'))`],
  ['TC10 Batas kuantitas satu', `def r = check('POST', '/api/orders', order(1), 201, vars.get('token')); if (r?.data?.orderNumber) vars.put('orderNumber', r.data.orderNumber.toString()); else throw new Exception('orderNumber tidak tersedia')`],
  ['TC11 Cancel order sendiri', `if (!vars.get('orderNumber')) throw new Exception('TC10 tidak membuat order'); check('POST', '/api/orders/' + vars.get('orderNumber') + '/cancel', null, 200, vars.get('token'))`],
  ['TC12 Stok tidak mencukupi', `check('POST', '/api/orders', order(1000000), 409, vars.get('token'))`],
  ['TC13 Kuantitas dua dan cleanup', `def r = check('POST', '/api/orders', order(2), 201, vars.get('token')); if (!r?.data?.orderNumber) throw new Exception('orderNumber tidak tersedia'); check('POST', '/api/orders/' + r.data.orderNumber + '/cancel', null, 200, vars.get('token'))`],
];
const common = `import groovy.json.JsonOutput
import groovy.json.JsonSlurper
import java.net.HttpURLConnection

def check = { String method, String path, body, int expected, String token = null ->
  def conn = (HttpURLConnection)new URL('http://127.0.0.1:18878' + path).openConnection()
  conn.setConnectTimeout(5000); conn.setReadTimeout(15000); conn.setRequestMethod(method)
  conn.setRequestProperty('Content-Type', 'application/json')
  if (token) conn.setRequestProperty('Authorization', 'Bearer ' + token)
  if (body != null) { conn.doOutput = true; conn.outputStream.withWriter('UTF-8') { it << JsonOutput.toJson(body) } }
  int status = conn.responseCode
  def stream = status < 400 ? conn.inputStream : conn.errorStream
  String text = stream == null ? '' : stream.getText('UTF-8')
  SampleResult.setResponseData('HTTP ' + status + ' expected ' + expected + '\\n' + text, 'UTF-8')
  SampleResult.setResponseCode(status.toString())
  if (status != expected) throw new Exception('Expected HTTP ' + expected + ', actual ' + status + ': ' + text)
  return text ? new JsonSlurper().parseText(text) : null
}
def order = { qty -> [items:[[productId:2,quantity:qty]], recipientName:'OAT Local', recipientPhone:'081234567890', shippingAddress:'Jalan Pengujian Lokal 123', paymentMethod:'qris'] }
try {
  CASE_BODY
  SampleResult.setSuccessful(true)
} catch (Exception e) {
  SampleResult.setSuccessful(false); SampleResult.setResponseMessage(e.message ?: e.toString())
}`;
const elements = cases.map(([name, code]) => `<JSR223Sampler guiclass="TestBeanGUI" testclass="JSR223Sampler" testname="${escape(name)}" enabled="true"><stringProp name="scriptLanguage">groovy</stringProp><stringProp name="script">${escape(common.replace('CASE_BODY', code))}</stringProp></JSR223Sampler><hashTree/>`).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0" jmeter="5.6.3"><hashTree>
<TestPlan guiclass="TestPlanGui" testclass="TestPlan" testname="OAT Lokal - 13 Test Case" enabled="true"><stringProp name="TestPlan.comments">Khusus emulator lokal 127.0.0.1:18878; tidak memakai production.</stringProp><elementProp name="TestPlan.user_defined_variables" elementType="Arguments" guiclass="ArgumentsPanel" testclass="Arguments" testname="Variables"><collectionProp name="Arguments.arguments"/></elementProp></TestPlan><hashTree>
<ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" testname="Uji Fungsional Lokal" enabled="true"><stringProp name="ThreadGroup.on_sample_error">continue</stringProp><elementProp name="ThreadGroup.main_controller" elementType="LoopController" guiclass="LoopControlPanel" testclass="LoopController" testname="Loop"><boolProp name="LoopController.continue_forever">false</boolProp><stringProp name="LoopController.loops">1</stringProp></elementProp><stringProp name="ThreadGroup.num_threads">1</stringProp><stringProp name="ThreadGroup.ramp_time">1</stringProp><boolProp name="ThreadGroup.scheduler">false</boolProp></ThreadGroup><hashTree>
${elements}
</hashTree></hashTree></hashTree></jmeterTestPlan>\n`;
fs.writeFileSync('oat/oat-local.jmx', xml);
