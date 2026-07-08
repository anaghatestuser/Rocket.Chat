import { render, screen } from '@testing-library/react';
import type { HTMLAttributes, ReactNode } from 'react';
import { forwardRef } from 'react';

import RoomList from './RoomList';

const mockCollapsedGroups: string[] = [];
const mockHandleClick = jest.fn();
const mockHandleKeyDown = jest.fn();
const mockUsePreventDefault = jest.fn();
const mockUseShortcutOpenMenu = jest.fn();

const rooms = [
	{ _id: 'general', name: 'general' },
	{ _id: 'support', name: 'support' },
	{ _id: 'alice', name: 'alice' },
];

const groupedUnreadInfo = [
	{ userMentions: 1, groupMentions: 0, unread: 3, tunread: [], tunreadUser: [], tunreadGroup: [] },
	{ userMentions: 0, groupMentions: 1, unread: 1, tunread: [], tunreadUser: [], tunreadGroup: [] },
	{ userMentions: 0, groupMentions: 0, unread: 0, tunread: [], tunreadUser: [], tunreadGroup: [] },
];

type MockSidebarVirtualListProps = {
	groups: {
		key: string;
		group: {
			groupTitle: string;
			unreadCount: (typeof groupedUnreadInfo)[number];
		};
		items: typeof rooms;
	}[];
	renderGroup: (group: { groupTitle: string; unreadCount: (typeof groupedUnreadInfo)[number] }, groupIndex: number) => ReactNode;
	renderItem: (
		item: (typeof rooms)[number],
		itemIndex: number,
		group: { groupTitle: string },
		groupIndex: number,
		rowIndex: number,
	) => ReactNode;
	getItemKey: (item: (typeof rooms)[number]) => string;
	overscan?: number;
};

const mockSidebarVirtualList = jest.fn(({ groups, renderGroup, renderItem, getItemKey }: MockSidebarVirtualListProps) => {
	let rowIndex = 0;

	return (
		<div data-testid='sidebar-virtual-list'>
			{groups.map(({ key, group, items }, groupIndex) => {
				rowIndex += 1;

				return (
					<section key={key} data-testid='virtual-group'>
						{renderGroup(group, groupIndex)}
						{items.map((item, itemIndex) => {
							const itemRowIndex = rowIndex;
							rowIndex += 1;

							return (
								<div key={getItemKey(item)} data-testid='virtual-item'>
									{renderItem(item, itemIndex, group, groupIndex, itemRowIndex)}
								</div>
							);
						})}
					</section>
				);
			})}
		</div>
	);
});

jest.mock('@rocket.chat/fuselage', () => ({
	Box: forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Box({ children, ...props }, ref) {
		return (
			<div ref={ref} {...props}>
				{children}
			</div>
		);
	}),
}));

jest.mock('@rocket.chat/ui-contexts', () => ({
	useUserId: () => 'user-id',
	useUserPreference: () => 'extended',
}));

jest.mock('react-i18next', () => ({
	useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('../components/SidebarVirtualList', () => ({
	__esModule: true,
	default: (props: MockSidebarVirtualListProps) => mockSidebarVirtualList(props),
}));

jest.mock('../../lib/RoomManager', () => ({
	useOpenedRoom: () => 'GENERAL',
}));

jest.mock('../hooks/useAvatarTemplate', () => ({
	useAvatarTemplate: () => 'AvatarTemplate',
}));

jest.mock('../hooks/useCollapsedGroups', () => ({
	useCollapsedGroups: () => ({
		collapsedGroups: mockCollapsedGroups,
		handleClick: mockHandleClick,
		handleKeyDown: mockHandleKeyDown,
	}),
}));

jest.mock('../hooks/usePreventDefault', () => ({
	usePreventDefault: (ref: unknown) => mockUsePreventDefault(ref),
}));

jest.mock('../hooks/useRoomList', () => ({
	useRoomList: () => ({
		groupsCount: [2, 1, 0],
		groupsList: ['Channels', 'Direct Messages', 'Empty Group'],
		roomList: rooms,
		groupedUnreadInfo,
	}),
}));

jest.mock('../hooks/useShortcutOpenMenu', () => ({
	useShortcutOpenMenu: (ref: unknown) => mockUseShortcutOpenMenu(ref),
}));

jest.mock('../hooks/useTemplateByViewMode', () => ({
	useTemplateByViewMode: () => 'SidebarItemTemplate',
}));

jest.mock('./RoomListCollapser', () => ({
	__esModule: true,
	default: ({ groupTitle, unreadCount }: { groupTitle: string; unreadCount: (typeof groupedUnreadInfo)[number] }) => (
		<button type='button' data-testid='group-header'>{`${groupTitle}:${unreadCount.unread}`}</button>
	),
}));

jest.mock('./RoomListRow', () => ({
	__esModule: true,
	default: ({ item }: { item: (typeof rooms)[number] }) => <div data-testid='room-row'>{item.name}</div>,
}));

jest.mock('./RoomListRowWrapper', () => ({
	__esModule: true,
	default: ({ children, ...props }: { children: ReactNode } & HTMLAttributes<HTMLDivElement>) => (
		<div data-testid='room-row-wrapper' {...props}>
			{children}
		</div>
	),
}));

describe('RoomList', () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('passes grouped room data to SidebarVirtualList', () => {
		render(<RoomList />);

		expect(screen.getByTestId('sidebar-virtual-list')).toBeInTheDocument();
		expect(mockSidebarVirtualList).toHaveBeenCalledWith(
			expect.objectContaining({
				groups: [
					{
						key: '0:Channels',
						group: {
							groupTitle: 'Channels',
							unreadCount: groupedUnreadInfo[0],
						},
						items: [rooms[0], rooms[1]],
					},
					{
						key: '1:Direct Messages',
						group: {
							groupTitle: 'Direct Messages',
							unreadCount: groupedUnreadInfo[1],
						},
						items: [rooms[2]],
					},
					{
						key: '2:Empty Group',
						group: {
							groupTitle: 'Empty Group',
							unreadCount: groupedUnreadInfo[2],
						},
						items: [],
					},
				],
				overscan: 25,
			}),
		);
		expect(screen.getAllByTestId('group-header').map((element) => element.textContent)).toEqual([
			'Channels:3',
			'Direct Messages:1',
			'Empty Group:0',
		]);
		expect(screen.getAllByTestId('room-row-wrapper')).toHaveLength(3);
		expect(screen.getAllByTestId('room-row-wrapper').map((element) => element.getAttribute('data-index'))).toEqual(['1', '2', '4']);
		expect(screen.getAllByTestId('room-row').map((element) => element.textContent)).toEqual(['general', 'support', 'alice']);
	});
});
