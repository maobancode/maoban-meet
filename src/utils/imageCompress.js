/**
 * 浏览器端图片压缩
 * 不上传第三方平台，纯本地 canvas 压缩
 */

/**
 * 压缩图片到指定大小以内
 * @param {File} file - 原始文件
 * @param {number} maxWidth - 最大宽度（默认 800）
 * @param {number} quality - 压缩质量 0-1（默认 0.7）
 * @param {number} maxSizeKB - 最大文件大小 KB（默认 200）
 * @returns {Promise<Blob>} 压缩后的 Blob
 */
export function compressImage(file, maxWidth = 800, quality = 0.7, maxSizeKB = 200) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (e) => {
      const img = new Image()
      img.src = e.target.result
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let { width, height } = img

        // 等比例缩放
        if (width > maxWidth) {
          height = Math.round(height * maxWidth / width)
          width = maxWidth
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        // 尝试压缩到目标大小
        const tryCompress = (q) => {
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error('图片压缩失败'))
              return
            }
            if (blob.size / 1024 <= maxSizeKB || q <= 0.1) {
              resolve(blob)
            } else {
              tryCompress(q - 0.1)
            }
          }, 'image/jpeg', q)
        }

        tryCompress(quality)
      }
      img.onerror = () => reject(new Error('图片加载失败'))
    }
    reader.onerror = () => reject(new Error('文件读取失败'))
  })
}

/**
 * 图片上传到 Supabase Storage
 */
export async function uploadImage(supabase, bucket, file, userId) {
  if (!file || !file.name) return { url: null, error: new Error('无效文件') }
  const ext = file.name.split('.').pop() || 'jpg'
  const fileName = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false
    })

  if (error) return { url: null, error }

  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(fileName)

  return { url: urlData?.publicUrl || null, error: null }
}
