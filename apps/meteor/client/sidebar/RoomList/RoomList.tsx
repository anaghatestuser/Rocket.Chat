import { Box } from '@rocket.chat/fuselage';
import { useUserPreference, useUserId } from '@rocket.chat/ui-contexts';
import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import RoomListCollapser from './RoomListCollapser';
import RoomListRow from './RoomListRow';
import RoomListRowWrapper from './RoomListRowWrapper';
import RoomListWrapper from './RoomListWrapper';
import { useOpenedRoom } from '../../lib/RoomManager';
import SidebarVirtualList from '../components/SidebarVirtualList';
import { useAvatarTemplate } from '../hooks/useAvatarTemplate';
import { useCollapsedGroups } from '../hooks/useCollapsedGroups';
import { usePreventDefault } from '../hooks/usePreventDefault';
import { useRoomList } from '../hooks/useRoomList';
import { useShortcutOpenMenu } from '../hooks/useShortcutOpenMenu';
import { useTemplateByViewMode } from '../hooks/useTemplateByViewMode';

const RoomList = () => {
	const { t } = useTranslation();
	const userId = useUserId();
	const isAnonymous = !userId;

	const { collapsedGroups, handleClick, handleKeyDown } = useCollapsedGroups();
	const { groupsCount, groupsList, roomList, groupedUnreadInfo } = useRoomList({ collapsedGroups });
	const avatarTemplate = useAvatarTemplate();
	const sideBarItemTemplate = useTemplateByViewMode();
	const ref = useRef<HTMLElement | null>(null);
	const openedRoom = useOpenedRoom() ?? '';
	const sidebarViewMode = useUserPreference<'extended' | 'medium' | 'condensed'>('sidebarViewMode') || 'extended';

	const extended = sidebarViewMode === 'extended';
	const itemData = useMemo(
		() => ({
			extended,
			t,
			SidebarItemTemplate: sideBarItemTemplate,
			AvatarTemplate: avatarTemplate,
			openedRoom,
			sidebarViewMode,
			isAnonymous,
			userId,
		}),
		[avatarTemplate, extended, isAnonymous, openedRoom, sideBarItemTemplate, sidebarViewMode, t, userId],
	);

	const virtualGroups = useMemo(() => {
		let roomOffset = 0;

		return groupsList.map((groupTitle, groupIndex) => {
			const count = groupsCount[groupIndex] ?? 0;
			const items = roomList.slice(roomOffset, roomOffset + count);
			roomOffset += count;

			return {
				key: `${groupIndex}:${groupTitle}`,
				group: {
					groupTitle,
					unreadCount: groupedUnreadInfo[groupIndex],
				},
				items,
			};
		});
	}, [groupedUnreadInfo, groupsCount, groupsList, roomList]);

	usePreventDefault(ref);
	useShortcutOpenMenu(ref);

	return (
		<Box position='relative' overflow='hidden' height='full' ref={ref}>
			<SidebarVirtualList
				groups={virtualGroups}
				as={RoomListWrapper}
				overscan={25}
				getItemKey={(item) => item._id}
				renderGroup={({ groupTitle, unreadCount }) => (
					<RoomListCollapser
						collapsedGroups={collapsedGroups}
						onClick={() => handleClick(groupTitle)}
						onKeyDown={(e) => handleKeyDown(e, groupTitle)}
						groupTitle={groupTitle}
						unreadCount={unreadCount}
					/>
				)}
				renderItem={(item, _itemIndex, _group, _groupIndex, rowIndex) => (
					<RoomListRowWrapper data-index={rowIndex}>
						<RoomListRow data={itemData} item={item} />
					</RoomListRowWrapper>
				)}
			/>
		</Box>
	);
};

export default RoomList;
