import type { IMessage } from '@rocket.chat/core-typings';
import { MessageTypes } from '@rocket.chat/message-types';
import { escapeHTML } from '@rocket.chat/string-helpers';
import emojione from 'emojione';
import type { TFunction } from 'i18next';

import { filterMarkdown } from '../../../../app/markdown/lib/markdown';

export const normalizeMessagePreview = (message: IMessage, t: TFunction): string | undefined => {
	const messageType = MessageTypes.getType(message);
	if (messageType?.system) {
		return escapeHTML(messageType.text(t, message));
	}

	if (message.msg) {
		return escapeHTML(filterMarkdown(emojione.shortnameToUnicode(message.msg)));
	}

	if (message.attachments) {
		const attachment = message.attachments.find((attachment) => attachment.title);

		if (attachment?.title) {
			return escapeHTML(attachment.title);
		}

		return t('Sent_an_attachment');
	}
};
