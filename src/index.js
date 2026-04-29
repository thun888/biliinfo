// 定义允许的主机列表
const ALLOWED_REFERER = ['hzchu.top','767678.xyz', 'localhost:4000', 'localhost:5000'];

export default {
  async fetch(request, env, ctx) {

		if (request.method === 'OPTIONS') {
    // 返回预检请求的响应，设置CORS标头
    	return new Response(null, {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*', // 允许所有源访问，您也可以指定特定的源
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', // 允许的HTTP方法
          'Access-Control-Allow-Headers': 'Content-Type', // 允许的请求标头
          'Access-Control-Max-Age': '86400', // 预检请求结果的缓存时间，以秒为单位
        },
      });
    }

		const url = new URL(request.url);
		const host = url.host;


		if (url.pathname === '/favicon.ico') {
			// 301 https://static.hzchu.top/favicon_main.ico
			return Response.redirect('https://static.hzchu.top/favicon_main.ico', 301);
		}

		if (url.pathname === '/api/v1/get_video_info') {
			// 检查 Referer 是否在允许的列表中
			const referer = request.headers.get('Referer');
			console.log(`Received request from host: ${host}, referer: ${referer}`);
			if (referer) {
				const refererHost = new URL(referer).host;
				let isAllowed = false;
				for (const allowedHost of ALLOWED_REFERER) {
					if (refererHost.endsWith(allowedHost)) {
						console.log(`Referer ${refererHost} is allowed.`);
						isAllowed = true;
						break;
					}
				}
				if (!isAllowed) {
					console.log(`Referer ${refererHost} is not allowed.`);
					return new Response('Forbidden', { status: 403 });
				}
			} else {
				return new Response('Forbidden', { status: 403 });
			}

			// 提取传入的参数 bvid
			const bvid = url.searchParams.get('bvid');
			if (bvid) {
				console.log(`Received bvid: ${bvid}`);
			} else {
				console.log('No bvid parameter found.');
			}
			// 请求 https://api.bilibili.com/x/web-interface/view?bvid=${bvid} 获取视频信息
			const request_url = `https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`;
			const cacheKey = new Request(request_url, {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36 Edg/147.0.0.0',
					'referer': 'https://www.bilibili.com/',
					'origin': 'https://www.bilibili.com',
				},
			});
			const cache = caches.default;
			const cachedResponse = await cache.match(cacheKey);
			if (cachedResponse) {
				console.log(`Cache hit for bvid ${bvid}`);
				return new Response(cachedResponse.body, {
					status: 200,
					headers: {
						'Content-Type': 'application/json',
						'Access-Control-Allow-Origin': '*', // 允许所有源访问，您也可以指定特定的源
					},
				});
			}
			console.log(`Cache miss for bvid ${bvid}, fetching from API...`);
			const apiResponse = await fetch(request_url);
			let apiData;
			try {
				apiData = await apiResponse.json();
			} catch (error) {
				console.error(`Error parsing API response for bvid ${bvid}:`, error);
				return new Response('Error fetching video info', { status: 500 });
			}

			// console.log(`API response for bvid ${bvid}:`, apiData);
			// 将 API 响应缓存起来，设置过期时间为 1 小时（3600 秒）
			await cache.put(cacheKey, new Response(JSON.stringify(apiData), {
				headers: {
					'Content-Type': 'application/json',
					'Cache-Control': 'public, max-age=3600', // 设置缓存过期时间为 1 小时
				},
			}));
			// 返回 API 响应
			return new Response(JSON.stringify(apiData), {
				status: 200,
				headers: {
					'Content-Type': 'application/json',
					'Access-Control-Allow-Origin': '*', // 允许所有源访问，您也可以指定特定的源
				},
			});
		}

		// 处理请求并返回响应
        let response = await fetch('https://raw.githubusercontent.com/thun888/custom-pages/refs/heads/main/v2/200.html');
        return new Response(await response.text(), {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache'
          }
        });
  },
};
