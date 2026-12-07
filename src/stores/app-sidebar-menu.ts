import { defineStore } from "pinia";

export const useAppSidebarMenuStore = defineStore({
  id: "appSidebarMenu",
  state: () => {
    return [{
		text: '온동네',
    	is_header: true
    },
    /*{ url: '/locationpay', icon: 'fa fa-money', title: '지역화폐'},*/
    { url: '/restaurant', icon: 'fa fa-utensils', title: '음식점',},
    { url: '/accommodation', icon: 'fa fa-hotel', title: '숙박업소'},
    { url: '/hairdressers', icon: 'fa fa-sitemap', title: '미용실'},
	{
		text: '온누리',
		is_header: true
	},
	{ url: '/onnuri/upload-history', icon: 'fa fa-list', title: '업로드 내역' },

		/*
		{ url: '/menu', icon: 'fa fa-align-left', title: 'Menu Level',
			children: [
				{ url: '/menu/menu-1-1', title: 'Menu 1.1',
					children: [
						{ url: '/menu/menu-1-1/menu-2-1', title: 'Menu 2.1',
							children: [
								{ url: '/menu/menu-1-1/menu-2-1/menu-3-1', title: 'Menu 3.1' },
								{ url: '/menu/menu-1-1/menu-2-1/menu-3-2', title: 'Menu 3.2' }
							]
						},
						{ url: '/menu/menu-1-1/menu-2-2', title: 'Menu 2.2' },
						{ url: '/menu/menu-1-1/menu-2-3', title: 'Menu 2.3' },
					]
				},
				{ url: '/menu/menu-1-2', title: 'Menu 1.2' },
				{ url: '/menu/menu-1-3', title: 'Menu 1.3' },
			]
		}*/]
  }
});
