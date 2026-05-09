const axios = require('axios');

const streamUrl = 'https://storm.vodvidl.site/proxy/file2%2FCCiSNVMpnuEI0SGtpidiv0rWdJAcriGQpPqq4eifiYbifrx6p5wXU1sUibHPV1qHKpqibHPVIqibHPIYibHP VKHPIQPKVKQPIVKHGLKUQPIVKHPIVKHKLPIHKPLVIHPLVKIPVHKLIPVHKLIPVHLPIHVLKPIVHLKPIHVLPIHPVLIKPHVLIKPHVLI.m3u8?headers=%7B%22referer%22%3A%22https%3A%2F%2Fvideostr.net%2F%22%2C%22origin%22%3A%22https%3A%2F%2Fvideostr.net%22%7D&host=rainorbit33.xyz';

const proxy = 'http://localhost:3000/stream?url=' + encodeURIComponent(streamUrl);

console.log('Testing:', proxy.substring(0, 100) + '...');

axios.head(proxy, { timeout: 10000, validateStatus: () => true })
  .then(r => {
    console.log('Status:', r.status);
    console.log('Content-Type:', r.headers['content-type']);
    console.log('Content-Length:', r.headers['content-length']);
  })
  .catch(e => {
    console.log('Error:', e.message);
    if (e.response) console.log('Status:', e.response.status);
  });