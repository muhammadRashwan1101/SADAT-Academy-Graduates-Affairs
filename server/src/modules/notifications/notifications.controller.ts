import { Request, Response, NextFunction } from 'express';
import { Notification } from '../../models/Notification';

export class NotificationsController {
  async getMyNotifications(req: Request, res: Response, next: NextFunction) {
    try {
      const recipientId = req.user!.userId;
      const notifications = await Notification.find({ recipientId })
        .sort({ createdAt: -1 })
        .limit(30);

      const unreadCount = await Notification.countDocuments({
        recipientId,
        readAt: { $exists: false },
      });

      res.json({
        success: true,
        data: {
          notifications,
          unreadCount,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const notification = await Notification.findOneAndUpdate(
        { _id: id, recipientId: req.user!.userId },
        { readAt: new Date() },
        { new: true }
      );
      res.json({ success: true, data: notification });
    } catch (err) {
      next(err);
    }
  }

  async markAllAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      await Notification.updateMany(
        { recipientId: req.user!.userId, readAt: { $exists: false } },
        { readAt: new Date() }
      );
      res.json({ success: true, message: 'تم تحديد جميع الإشعارات كمقروءة' });
    } catch (err) {
      next(err);
    }
  }
}

