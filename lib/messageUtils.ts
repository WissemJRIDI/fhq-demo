export function getMessageStatusIcon(status?: string): string {
  switch (status) {
    case 'sent':
      return '🕐' // Clock icon
    case 'server_received':
      return '→' // Right arrow
    case 'server_sent':
      return '←' // Left arrow
    case 'delivered':
      return '✓' // Tick
    case 'read':
      return '👁' // Eye icon
    default:
      return ''
  }
}

export function getMessageStatusColor(status?: string): string {
  switch (status) {
    case 'sent':
      return 'text-gray-400'
    case 'server_received':
      return 'text-blue-400'
    case 'server_sent':
      return 'text-blue-500'
    case 'delivered':
      return 'text-green-400'
    case 'read':
      return 'text-blue-600'
    default:
      return 'text-gray-400'
  }
} 