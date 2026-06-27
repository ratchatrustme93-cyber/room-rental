function crc16(str) {
  let crc = 0xFFFF
  for (const char of str) {
    crc ^= char.charCodeAt(0) << 8
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) : crc << 1
    }
    crc &= 0xFFFF
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function tlv(id, value) {
  return `${id}${value.length.toString().padStart(2, '0')}${value}`
}

export function generatePromptPayPayload(promptpayId, amount) {
  const sanitized = promptpayId.replace(/-/g, '').trim()

  let target
  if (sanitized.length === 13) {
    target = tlv('02', sanitized)
  } else {
    const phone = sanitized.startsWith('0') ? `0066${sanitized.slice(1)}` : `0066${sanitized}`
    target = tlv('01', phone)
  }

  const merchantInfo = tlv('00', 'A000000677010111') + target

  const payload = [
    tlv('00', '01'),
    tlv('01', '12'),
    tlv('29', merchantInfo),
    tlv('53', '764'),
    tlv('54', amount.toFixed(2)),
    tlv('58', 'TH'),
    '6304',
  ].join('')

  return payload + crc16(payload)
}
