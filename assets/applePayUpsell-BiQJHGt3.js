import{V as f,j as o}from"./index-4lc-8LkI.js";import{a as s}from"./icons-E22g7mgQ.js";import{i as h,a as w,b as g,c as y,d as x,e as d,f as k}from"./digistoreReview-Cvr6jYR5.js";function I(){if(typeof window>"u"||!f(window.location.hostname)||window.__tinaExternalScriptsAllowed!==!0||window.location.hash)return null;const e=window.location.pathname.replace(/\/+$/,"");if(!h(e)||!document.querySelector(`meta[name="${w}"][content="enabled"]`))return null;const t=new URLSearchParams(window.location.search).getAll(g);return t.length===1&&y.test(t[0])?{path:e,session:t[0]}:null}function E(){if(document.getElementById("tina-digistore-review-sdk"))return;const e=document.createElement("script");e.id="tina-digistore-review-sdk",e.src=k,e.onload=()=>window.digistoreUpsell?.(),document.head.appendChild(e)}function u({review:e,decision:t,style:n,...m}){const r=x(e.path,t),p=s.useRef(null),[i,b]=s.useState(!1);return s.useEffect(()=>{const a=p.current;if(!a)return;const l=()=>b(d(a.href,r,e.session)),c=new MutationObserver(l);return c.observe(a,{attributes:!0,attributeFilter:["href"]}),l(),E(),()=>c.disconnect()},[r,e.session]),o.jsx("a",{...m,ref:p,href:r,rel:"noreferrer","aria-disabled":!i||void 0,tabIndex:i?void 0:-1,style:i?n:{...n,visibility:"hidden",pointerEvents:"none"},onClickCapture:a=>{d(a.currentTarget.href,r,e.session)||(a.preventDefault(),a.stopPropagation(),a.nativeEvent.stopImmediatePropagation())}})}function S({review:e,onClick:t,...n}){return e?o.jsx(u,{...n,review:e,decision:"yes"}):o.jsx("a",{...n,onClick:t})}function D({review:e,onClick:t,...n}){return e?o.jsx(u,{...n,review:e,decision:"no"}):o.jsx("button",{...n,onClick:t})}function P(){if(document.getElementById("cb-apple-pay-upsell-script"))return;const e=document.createElement("script");e.id="cb-apple-pay-upsell-script",e.defer=!0,e.textContent=`
(async () => {
    var _a;
    const sdkReady = new Promise((res) => {
        window.addEventListener('CB-apple-pay-ready', res);
    });
    const urlParams = new URLSearchParams(window.location.search);
    const isAppleCustomer = urlParams.get('pmt') === 'apple';
    if (!isAppleCustomer || !((_a = window.ApplePaySession) === null || _a === void 0 ? void 0 : _a.canMakePayments())) {
        return;
    }
    const el = document.createElement('script');
    el.src = 'https://apple-sdk.clickbank.net/cb-apple-pay.js';
    el.type = 'module';
    document.head.appendChild(el);
    const itemToHrefMap = {};
    const itemErrorCount = {};
    let fallbackHref = '';
    window.defaultCBAppleErrorHandler = (event) => {
        const { type, item: incomingItem } = event.detail;
        const item = incomingItem || 'global';
        itemErrorCount[item] = (itemErrorCount[item] || 0) + 1;
        if (itemErrorCount[item] > 1) {
            const redirect = itemToHrefMap[item] || fallbackHref;
            if (redirect) {
                window.location.href = redirect;
            }
        }
        switch (type) {
            case 'payment':
                window.alert('Payment not accepted - please try again!');
                break;
            default:
                window.alert('Unable to process transaction - please try again!');
        }
    };
    window.addEventListener('CB-apple-pay-error', window.defaultCBAppleErrorHandler);
    const sheet = document.createElement('style');
    sheet.innerHTML = \`@supports (-webkit-appearance: -apple-pay-button) {
		.CB-apple-pay-button {
			height: 3.125rem;
			width: 200px;
			display: inline-block;
			-webkit-appearance: -apple-pay-button;
			-apple-pay-button-type: buy;
			-apple-pay-button-style: black;
			box-shadow:
				rgb(0 0 0 / 20%) 0px 3px 1px -2px,
				rgb(0 0 0 / 14%) 0px 2px 2px 0px,
				rgb(0 0 0 / 12%) 0px 1px 5px 0px;
		}

		.CB-apple-pay-button:hover {
			cursor: pointer;
		}

		.CB-apple-pay-button:disabled {
			cursor: not-allowed;
		}
	}

	@supports not (-webkit-appearance: -apple-pay-button) {
		.CB-apple-pay-button {
			display: inline-block;
			background-size: 100% 50%;
			background-repeat: no-repeat;
			background-position: 50% 50%;
			border-radius: 5px;
			padding: 0px;
			box-sizing: border-box;
			min-width: 200px;
			height: 3.125rem;
			background-image: -webkit-named-image(apple-pay-logo-white);
			background-color: black;
			border: 1px solid black;
			box-shadow:
				rgb(0 0 0 / 20%) 0px 3px 1px -2px,
				rgb(0 0 0 / 14%) 0px 2px 2px 0px,
				rgb(0 0 0 / 12%) 0px 1px 5px 0px;
			width: 200px;
		}

		.CB-apple-pay-button:hover {
			cursor: pointer;
		}

		.CB-apple-pay-button:disabled {
			cursor: not-allowed;
		}
	}\`;
    document.head.appendChild(sheet);
    const anchorTags = document.querySelectorAll('a[href*="cbur=a"]');
    if (anchorTags.length === 0) {
        return;
    }
    for (let i = 0; i < anchorTags.length; i++) {
        const tag = anchorTags[i];
        const { href } = tag;
        const paylink = new URL(href);
        if (paylink.protocol !== 'https:') {
            continue;
        }
        const [, seller] = /([a-zA-Z\\d]{5,10})\\.pay\\.clickbank(-tst)?\\.net/.exec(paylink.hostname) || [];
        const tagParams = new URLSearchParams(paylink.search);
        const item = tagParams.get('cbitems');
        if (!item) {
            continue;
        }
        itemToHrefMap[item] = href;
        if (!seller) {
            continue;
        }
        if (!fallbackHref) {
            fallbackHref = href;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.classList.add('CB-apple-pay-button');
        btn.dataset.item = item;
        btn.dataset.seller = seller;
        tag.after(btn);
        tag.remove();
    }
    await sdkReady;
    window.CBApplePaySdk.init();
})();
`,document.head.appendChild(e)}function B(){const e=document.getElementById("cb-apple-pay-upsell-script");e&&e.remove()}export{S as D,D as a,I as g,P as i,B as r};
